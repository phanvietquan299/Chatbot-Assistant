from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from django.views.generic import RedirectView
from django.http import JsonResponse

from users.views import AdminImportUsersView
from documents.views import UploadDocumentView

def health_check(request):
    return JsonResponse({"status": "ok"})

urlpatterns = [
    path("", RedirectView.as_view(url="/users/health/", permanent=False)),
    path("health/", health_check, name="health"),
    path("admin/", admin.site.urls),
    path("api/admin/import-users", AdminImportUsersView.as_view(), name="admin-import-users"),
    path("api/upload-document", UploadDocumentView.as_view(), name="upload-document"),
    path("users/", include("users.urls")),
    path("subjects/", include("subjects.urls")),
    path("documents/", include("documents.urls")),
    path("chat/", include("chat.urls")),
    path("activity-logs/", include("activity_logs.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
