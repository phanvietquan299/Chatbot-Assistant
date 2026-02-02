from django.contrib import admin
from .models import User

@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('id', 'email', 'full_name', 'role', 'phone', 'created_at')
    list_filter = ('role', 'created_at', 'is_active')
    search_fields = ('email', 'full_name')
    readonly_fields = ('created_at', 'updated_at')
    fieldsets = (
        ('Personal', {'fields': ('email', 'full_name', 'phone', 'bio')}),
        ('Role', {'fields': ('role',)}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser')}),
        ('Timestamps', {'fields': ('created_at', 'updated_at')}),
    )
