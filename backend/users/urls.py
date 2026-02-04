from django.urls import path
from .views import user_list, create_user

urlpatterns = [
    path('users/', user_list),
    path('users/create/', create_user),
]