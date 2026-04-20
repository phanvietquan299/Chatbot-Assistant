from django.db import models
from users.models import User
from subjects.models import Subject


class ChatSession(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="chat_sessions",
        null=True,
        blank=True,
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="chat_sessions",
        null=True,
        blank=True,
    )

    title = models.CharField(
        max_length=255,
        blank=True,
        default="New Chat"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['user', 'subject']),
            models.Index(fields=['-updated_at']),
        ]

    def __str__(self):
        owner = self.user.email if self.user else "unassigned"
        subject_label = self.subject.subject_code if self.subject else "general"
        return f"Chat: {owner} - {subject_label}"

    def get_message_count(self):
        return self.messages.count()


class ChatMessage(models.Model):
    
    class Sender(models.TextChoices):
        USER = "USER", "User"
        BOT = "BOT", "Bot (AI)"
    
    session = models.ForeignKey(
        ChatSession,
        on_delete=models.CASCADE,
        related_name="messages"
    )
    sender = models.CharField(
        max_length=10,
        choices=Sender.choices
    )
    content = models.TextField()
    
    # Optional: for storing metadata from AI responses
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Additional data like confidence score, sources, etc."
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['session', 'created_at']),
        ]
    
    def __str__(self):
        preview = self.content[:50] + "..." if len(self.content) > 50 else self.content
        return f"{self.get_sender_display()}: {preview}"


class Quiz(models.Model):
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="quizzes",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    chapter = models.CharField(max_length=100, blank=True, default="")
    questions = models.JSONField(default=list, blank=True)
    is_generated = models.BooleanField(default=False)
    source_session = models.ForeignKey(
        ChatSession,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="generated_quizzes",
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_quizzes",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["subject", "created_at"]),
            models.Index(fields=["is_active"]),
        ]

    def __str__(self):
        return f"Quiz {self.id} - {self.subject.subject_code} - {self.title}"


class QuizAttempt(models.Model):
    quiz = models.ForeignKey(
        Quiz,
        on_delete=models.CASCADE,
        related_name="attempts",
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="quiz_attempts",
    )
    answers = models.JSONField(default=list, blank=True)
    score = models.FloatField(default=0.0)
    total_questions = models.IntegerField(default=0)
    started_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-submitted_at"]
        indexes = [
            models.Index(fields=["quiz", "student"]),
            models.Index(fields=["student", "submitted_at"]),
        ]

    def __str__(self):
        return f"Attempt {self.id} - quiz:{self.quiz_id} - student:{self.student_id}"


class AIModelConfig(models.Model):
    class Provider(models.TextChoices):
        CONTEXTUAL = "contextual", "Contextual"
        OPENAI = "openai", "OpenAI"
        GEMINI = "gemini", "Gemini"
        GROQ = "groq", "Groq"
        OLLAMA = "ollama", "Ollama"

    provider = models.CharField(max_length=32, choices=Provider.choices, default=Provider.CONTEXTUAL)
    model = models.CharField(max_length=100, blank=True, default="")
    temperature = models.FloatField(default=0.2)
    max_tokens = models.PositiveIntegerField(default=1024)
    is_active = models.BooleanField(default=True)
    updated_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_ai_configs",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"AIConfig(provider={self.provider}, model={self.model or 'default'})"
