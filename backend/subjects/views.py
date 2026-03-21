from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from .models import Subject, SubjectEnrollment
from .serializers import SubjectSerializer, SubjectEnrollmentSerializer
from users.permissions import IsAdmin


class SubjectViewSet(ModelViewSet):
    queryset = Subject.objects.prefetch_related("teachers", "students").all()
    serializer_class = SubjectSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]


class SubjectEnrollmentViewSet(ModelViewSet):
    queryset = SubjectEnrollment.objects.select_related("subject", "student").all()
    serializer_class = SubjectEnrollmentSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]
