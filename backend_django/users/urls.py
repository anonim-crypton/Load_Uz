from django.urls import path
from .views import CustomLoginView, AdminNotificationLogView

urlpatterns = [
    path('login/', CustomLoginView.as_view(), name='login'),
    path('admin-notification-log/', AdminNotificationLogView.as_view(), name='admin-notification-log'),
]
