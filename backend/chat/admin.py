from django.contrib import admin

from .models import ChatMessage, ChatSession, Quiz, QuizAttempt


@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
	list_display = ("id", "subject", "user", "guest_id", "title", "is_active", "updated_at")
	list_filter = ("is_active", "updated_at")
	search_fields = ("title", "subject__subject_code", "user__email", "guest_id")


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
	list_display = ("id", "session", "sender", "created_at")
	list_filter = ("sender", "created_at")
	search_fields = ("session__title", "content")


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
	list_display = ("id", "subject", "title", "chapter", "is_generated", "created_at", "is_active")
	list_filter = ("is_generated", "is_active", "created_at")
	search_fields = ("title", "subject__subject_code", "chapter")


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
	list_display = ("id", "quiz", "student", "score", "total_questions", "submitted_at")
	list_filter = ("submitted_at",)
	search_fields = ("quiz__title", "student__email", "student__full_name")
