from django.db import models
import os
from users.models import User
from subjects.models import Subject


class Document(models.Model):    
    class DocumentType(models.TextChoices):
        LECTURE = "LECTURE", "Lecture Notes"
        ASSIGNMENT = "ASSIGNMENT", "Assignment"
        EXAM = "EXAM", "Exam Paper"
        REFERENCE = "REFERENCE", "Reference Material"
        OTHER = "OTHER", "Other"
    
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
        limit_choices_to={"role": User.Role.TEACHER}
    )
    
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    file = models.FileField(upload_to="documents/", null=True, blank=True)
    file_path = models.TextField(blank=True, default="")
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
        return os.path.splitext(self.file_path)[1].lower()
    
    def get_file_size_mb(self):
        if self.file_size:
            return round(self.file_size / (1024 * 1024), 2)
        return 0
