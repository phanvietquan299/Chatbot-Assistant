from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView
<<<<<<< Updated upstream
=======
from django.conf import settings
from django.conf.urls.static import static
>>>>>>> Stashed changes

urlpatterns = [
    path("", RedirectView.as_view(url="/users/health/", permanent=False)),
    path("admin/", admin.site.urls),
    path("users/", include("users.urls")),
    path("subjects/", include("subjects.urls")),
    path("documents/", include("documents.urls")),
<<<<<<< Updated upstream
=======
    path("subjects/", include("subjects.urls")),
>>>>>>> Stashed changes
    path("chat/", include("chat.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
