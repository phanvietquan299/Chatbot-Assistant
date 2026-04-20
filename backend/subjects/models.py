from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from users.models import User


class Subject(models.Model):    
    class SubjectStatus(models.TextChoices):
        OPEN = "OPEN", "Open"
        CLOSE = "CLOSE", "Close"

    subject_code = models.CharField(
        max_length=20,
        unique=True,
        db_index=True,
        help_text="Unique identifier for the subject (e.g., CS101)"
    )
    subject_name = models.CharField(
        max_length=255,
        help_text="Full name of the subject"
    )
    description = models.TextField(
        blank=True,
        null=True,
        help_text="Detailed description of the subject"
    )
    credits = models.IntegerField(
        default=3,
        validators=[MinValueValidator(1), MaxValueValidator(6)],
        help_text="Number of credits for this subject"
    )
    status = models.CharField(
        max_length=10,
        choices=SubjectStatus.choices,
        default=SubjectStatus.OPEN,
        db_index=True,
    )
    
    # Academic Timeline
    academic_year = models.CharField(
        max_length=9,
        default='2024-2025',
        db_index=True,
        help_text="Academic year format: YYYY-YYYY (e.g., 2024-2025)"
    )
    semester = models.CharField(
        max_length=10,
        choices=[('1', 'Semester 1'), ('2', 'Semester 2'), ('SUMMER', 'Summer')],
        default='1',
        db_index=True
    )
    start_date = models.DateField(
        blank=True,
        null=True,
        help_text="Planned start date of the subject"
    )
    end_date = models.DateField(
        blank=True,
        null=True,
        help_text="Planned end date of the subject"
    )
    lifecycle_status = models.CharField(
        max_length=20,
        choices=[
            ('NOT_STARTED', 'Not Started'),
            ('ONGOING', 'Ongoing'),
            ('ENDED', 'Ended')
        ],
        default='NOT_STARTED',
        db_index=True
    )
    
    # Relationships
    students = models.ManyToManyField(
        User,
        related_name="enrolled_subjects",
        limit_choices_to={"role": User.Role.STUDENT},
        blank=True,
        through='SubjectEnrollment'
    )
    teachers = models.ManyToManyField(
        User,
        related_name="teaching_subjects",
        limit_choices_to={"role": User.Role.TEACHER},
        blank=True
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        ordering = ['subject_code']
        indexes = [
            models.Index(fields=['subject_code']),
            models.Index(fields=['is_active']),
            models.Index(fields=['academic_year', 'semester']),
            models.Index(fields=['lifecycle_status']),
        ]
    
    def __str__(self):
        return f"{self.subject_code} - {self.subject_name}"

    def save(self, *args, **kwargs):
        if self.status not in {self.SubjectStatus.OPEN, self.SubjectStatus.CLOSE}:
            self.status = self.SubjectStatus.OPEN if self.is_active else self.SubjectStatus.CLOSE
        self.is_active = self.status == self.SubjectStatus.OPEN
        super().save(*args, **kwargs)

    @property
    def is_open(self):
        return self.status == self.SubjectStatus.OPEN
    
    def get_active_students_count(self):
        return self.students.filter(is_active=True).count()
    
    def get_teachers_list(self):
        return list(self.teachers.values_list('full_name', flat=True))


class SubjectEnrollment(models.Model):
    """Track student enrollments in subjects with their grades"""
    
    class EnrollmentStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        DROPPED = "DROPPED", "Dropped"
    
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="enrollments"
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="subject_enrollments",
        limit_choices_to={"role": User.Role.STUDENT}
    )
    
    status = models.CharField(
        max_length=20,
        choices=EnrollmentStatus.choices,
        default=EnrollmentStatus.ACTIVE
    )
    grade = models.FloatField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(10)]
    )
    
    enrolled_date = models.DateTimeField(auto_now_add=True)
    completed_date = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        unique_together = ['subject', 'student']
        ordering = ['-enrolled_date']
    
    def __str__(self):
        return f"{self.student.email} - {self.subject.subject_code}"


class ExamSchedule(models.Model):
    class ExamType(models.TextChoices):
        MIDTERM = "MIDTERM", "Midterm"
        FINAL = "FINAL", "Final"
        QUIZ = "QUIZ", "Quiz"
        OTHER = "OTHER", "Other"

    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="exam_schedules",
    )
    title = models.CharField(max_length=255)
    exam_type = models.CharField(max_length=20, choices=ExamType.choices, default=ExamType.FINAL)
    exam_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=100, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_exam_schedules",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["exam_date", "start_time"]
        indexes = [
            models.Index(fields=["subject", "exam_date"]),
            models.Index(fields=["is_active"]),
        ]

    def __str__(self):
        return f"{self.subject.subject_code} - {self.title} ({self.exam_date})"
