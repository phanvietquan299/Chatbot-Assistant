from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.viewsets import ModelViewSet
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView
import logging

from documents.models import Document
from documents.serializers import DocumentSerializer
from documents.tasks import process_document_task
from users.models import User
from users.permissions import IsAdminOrTeacher

logger = logging.getLogger(__name__)


class DocumentViewSet(ModelViewSet):
    queryset = Document.objects.select_related("subject", "uploaded_by").all()
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        queryset = super().get_queryset()
        subject_id = self.request.query_params.get("subject_id")
        uploaded_by = self.request.query_params.get("uploaded_by")
        user = self.request.user

        # Teacher: only docs from assigned subjects
        if user.role == User.Role.TEACHER and not user.is_superuser:
            queryset = queryset.filter(subject__teachers=user)

        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)
        if uploaded_by:
            queryset = queryset.filter(uploaded_by_id=uploaded_by)
        return queryset

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]
    
    def perform_create(self, serializer):
        document = serializer.save(uploaded_by=self.request.user)
        
        logger.info(f"Document created: {document.title}")
        logger.info(f"  ID: {document.id}")
        logger.info(f"  Subject: {document.subject.subject_code if document.subject else 'N/A'}")
        logger.info(f"  Uploaded by: {self.request.user.email}")
        
        # Trigger ingestion pipeline asynchronously
        if document.file:
            file_path = document.file.path
            logger.info(f"Queueing document for processing: {document.title}")
            # Cho chạy nền để tránh timeout. Dùng Celery để xử lý nền và retry nếu có lỗi
            process_document_task.delay(document.id, file_path)
            logger.info(f"Document {document.title} queued with task ID {document.id}")
    
    def perform_update(self, serializer):
        document = serializer.save()
        
        # Check if file was updated
        if 'file' in serializer.validated_data and document.file:
            logger.info(f"Re-processing document: {document.title}")
            file_path = document.file.path
            # Cho chạy nền để tránh timeout. Dùng Celery để xử lý nền và retry nếu có lỗi
            process_document_task.delay(document.id, file_path, reprocess=True)
            logger.info(f"Document {document.title} queued for re-processing with id {document.id}")


class UploadDocumentView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrTeacher]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        logger.info(f"Upload document request from {request.user.email}")
        
        serializer = DocumentSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        document = serializer.save(uploaded_by=request.user)

        logger.info(f"Document created via UploadDocumentView: {document.title}")
        logger.info(f"  ID: {document.id}")
        logger.info(f"  Subject: {document.subject.subject_code if document.subject else 'N/A'}")

        if document.file:
            logger.info(f"Queueing document for processing: {document.title}")
            process_document_task.delay(document.id, document.file.path)

        return Response(DocumentSerializer(document, context={"request": request}).data, status=status.HTTP_201_CREATED)
