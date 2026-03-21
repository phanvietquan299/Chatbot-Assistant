from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager

from django.contrib.auth.models import BaseUserManager

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(email, password, **extra_fields)


class UserManager(BaseUserManager):
    """Custom manager that uses email as the unique identifier instead of username."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", "ADMIN")
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    objects = UserManager()

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        TEACHER = "TEACHER", "Teacher"
        STUDENT = "STUDENT", "Student"
    
    # Remove default fields
    first_name = None
    last_name = None
    
    # Custom fields
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=255, blank=True) # Động bộ với fixture
    phone = models.CharField(max_length=20, blank=True)
    
    role = models.CharField(
        max_length=50,
        choices=Role.choices,
        default=Role.STUDENT,
        db_index=True
    )
    
    bio = models.TextField(blank=True, null=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    username = None # username đc kế thừa từ AbstractUser, nhưng ta ko dùng đến nên set = None
    
    # Configuration
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = [] # Vì email là USERNAME_FIELD nên ko cần thêm vào đây
    
    objects = UserManager()
    
    # Fix related_name conflicts
    groups = models.ManyToManyField(
        'auth.Group',
        related_name='custom_user_groups',
        blank=True,
        help_text='The groups this user belongs to.',
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='custom_user_permissions',
        blank=True,
        help_text='Specific permissions for this user.',
    )
    
    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['role']),
        ]
    
    def __str__(self):
        return f"{self.email} ({self.get_role_display()})"
    
    @property
    def is_teacher(self):
        return self.role == self.Role.TEACHER
    
    @property
    def is_student(self):
        return self.role == self.Role.STUDENT
    
    @property
    def is_admin(self):
        return self.role == self.Role.ADMIN or self.is_staff


class BlacklistedToken(models.Model):
    class TokenType(models.TextChoices):
        ACCESS = "access", "Access"
        REFRESH = "refresh", "Refresh"

    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="blacklisted_tokens",
    )
    jti = models.CharField(max_length=64, unique=True, db_index=True)
    token_type = models.CharField(
        max_length=10,
        choices=TokenType.choices,
        db_index=True,
    )
    expires_at = models.DateTimeField(db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["token_type", "expires_at"]),
        ]

    def __str__(self):
        return f"{self.token_type} - {self.jti}"

