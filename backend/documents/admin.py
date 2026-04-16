from django.contrib import admin

from .models import Document, DocumentChunk


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
	list_display = ("id", "title", "subject", "uploaded_by", "file_type", "file_size", "is_active", "created_at")
	list_filter = ("file_type", "is_active", "created_at")
	search_fields = ("title", "subject__subject_code", "uploaded_by__email")


@admin.register(DocumentChunk)
class DocumentChunkAdmin(admin.ModelAdmin):
	list_display = ("id", "document", "chunk_index", "page_number", "is_active")
	list_filter = ("is_active", "page_number")
	search_fields = ("document__title", "document__subject__subject_code", "content")
