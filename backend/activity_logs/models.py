from django.db import models
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from users.models import User


class ActivityLog(models.Model):
    """Generic activity log for tracking user actions across the system"""
    
    class ActionType(models.TextChoices):
        LOGIN = "LOGIN", "Login"
        LOGOUT = "LOGOUT", "Logout"
        UPLOAD = "UPLOAD", "Upload Document"
        DOWNLOAD = "DOWNLOAD", "Download Document"
        ENROLL = "ENROLL", "Enroll in Subject"
        MESSAGE = "MESSAGE", "Send Message"
        CREATE = "CREATE", "Create"
        UPDATE = "UPDATE", "Update"
        DELETE = "DELETE", "Delete"
        VIEW = "VIEW", "View"
    
    # User who performed the action
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name="activities"
    )
    
    action = models.CharField(
        max_length=20,
        choices=ActionType.choices,
        db_index=True
    )
    
    description = models.CharField(
        max_length=500,
        help_text="Human-readable description of the action"
    )
    
    # Generic relation to any model
    content_type = models.ForeignKey(
        ContentType,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    object_id = models.PositiveIntegerField(null=True, blank=True)
    content_object = GenericForeignKey("content_type", "object_id")
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    ip_address = models.GenericIPAddressField(
        null=True,
        blank=True,
        help_text="IP address of the client"
    )
    user_agent = models.TextField(
        blank=True,
        help_text="Browser/client information"
    )
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['action', '-created_at']),
            models.Index(fields=['content_type', 'object_id']),
        ]
    
    def __str__(self):
        user_email = self.user.email if self.user else "System"
        return f"{user_email} - {self.get_action_display()} ({self.created_at})"
