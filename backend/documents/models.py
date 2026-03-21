import os
import uuid
from django.db import models
from django.utils.deconstruct import deconstructible
from users.models import User
from subjects.models import Subject


@deconstructible
class DocumentFilePath:
    """Callable for document upload path: documents/<subject_code>/<filename>"""
    def __call__(self, instance, filename):
        ext = os.path.splitext(filename)[1].lower()
        safe_name = f"{uuid.uuid4().hex}{ext}"
        if instance.subject:
            return f"documents/{instance.subject.subject_code}/{safe_name}"
        return f"documents/misc/{safe_name}"


class Document(models.Model):
    class DocumentType(models.TextChoices):
        LECTURE = "LECTURE", "Bài giảng"
        ASSIGNMENT = "ASSIGNMENT", "Bài tập"
        EXAM = "EXAM", "Đề thi"
        REFERENCE = "REFERENCE", "Tài liệu tham khảo"
        OTHER = "OTHER", "Khác"

    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="documents"
    )
    uploaded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name="uploaded_documents",
        blank=True,
    )

    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    file = models.FileField(upload_to=DocumentFilePath(), null=True, blank=True)
    file_type = models.CharField(
        max_length=50,
        choices=DocumentType.choices,
        default=DocumentType.REFERENCE
    )

    file_size = models.BigIntegerField(
        help_text="File size in bytes",
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['subject', 'is_active']),
            models.Index(fields=['-created_at']),
        ]

    def __str__(self):
        return f"{self.title} ({self.subject.subject_code})"

    def get_file_extension(self):
        if self.file:
            return os.path.splitext(self.file.name)[1].lower()
        return ""

    def get_file_size_mb(self):
        if self.file_size:
            return round(self.file_size / (1024 * 1024), 2)
        return 0

    def save(self, *args, **kwargs):
        if self.file and not self.file_size:
            self.file_size = self.file.size
        super().save(*args, **kwargs)
