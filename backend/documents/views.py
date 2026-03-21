from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet
<<<<<<< Updated upstream
=======
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
>>>>>>> Stashed changes

from documents.models import Document
from documents.serializers import DocumentSerializer
from users.permissions import IsAdminOrTeacher


class DocumentViewSet(ModelViewSet):
    queryset = Document.objects.select_related("subject", "uploaded_by").all()
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
<<<<<<< Updated upstream
=======
    parser_classes = [MultiPartParser, FormParser, JSONParser]
>>>>>>> Stashed changes

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]
<<<<<<< Updated upstream
=======

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)
>>>>>>> Stashed changes
