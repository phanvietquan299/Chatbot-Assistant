from django.contrib import admin

from .models import ExamSchedule, Subject, SubjectEnrollment


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
	list_display = ("id", "subject_code", "subject_name", "credits", "status", "is_active", "created_at")
	list_filter = ("status", "is_active", "created_at")
	search_fields = ("subject_code", "subject_name")
	filter_horizontal = ("teachers",)


@admin.register(SubjectEnrollment)
class SubjectEnrollmentAdmin(admin.ModelAdmin):
	list_display = ("id", "subject", "student", "status", "grade", "enrolled_date")
	list_filter = ("status", "enrolled_date")
	search_fields = ("subject__subject_code", "student__email", "student__full_name")


@admin.register(ExamSchedule)
class ExamScheduleAdmin(admin.ModelAdmin):
	list_display = ("id", "subject", "title", "exam_type", "exam_date", "start_time", "room", "is_active")
	list_filter = ("exam_type", "is_active", "exam_date")
	search_fields = ("title", "subject__subject_code", "room")
