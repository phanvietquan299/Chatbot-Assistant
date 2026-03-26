import logging

from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.viewsets import ModelViewSet

from documents.models import Document
from documents.serializers import DocumentSerializer
from users.permissions import IsAdminOrTeacher

logger = logging.getLogger(__name__)


class DocumentViewSet(ModelViewSet):
    queryset = Document.objects.select_related("subject", "uploaded_by").all()
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]
    
    def perform_create(self, serializer):
        document = serializer.save(uploaded_by=self.request.user)
        
        # Trigger ingestion pipeline asynchronously
        print(f"Triggering async ingestion for: {document.title}")
        
        if document.file:
            file_path = document.file.path
            self._enqueue_ingestion(document.id, file_path)
    
    def perform_update(self, serializer):
        document = serializer.save()
        
        # Check if file was updated
        if 'file' in serializer.validated_data and document.file:
            print(f"Re-processing document: {document.title}")
            file_path = document.file.path
            self._enqueue_ingestion(document.id, file_path, reprocess=True)

    def _enqueue_ingestion(self, document_id, file_path, reprocess=False):
        try:
            from documents.tasks import process_document_task
        except ImportError:
            logger.warning("documents.tasks.process_document_task is not available; skipping ingestion.")
            return

        process_document_task.delay(document_id, file_path, reprocess=reprocess)
