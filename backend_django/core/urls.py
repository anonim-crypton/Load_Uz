from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from users import views


# Admin URL
SECRET_ADMIN_URL = 'admin/'

def admin_token_view(request, *args, **kwargs):
    return admin.site.index(request)

urlpatterns = [
    # Catch token URLs to prevent 404 on page refresh, served directly by admin index
    path('admin/view/<path:extra>/', admin_token_view),
    path('admin/view/<path:extra>', admin_token_view),

    # Sync status endpoint for live refresh (MUST BE BEFORE admin.site.urls)
    path('admin/sync-status/', views.admin_sync_status_view, name='admin_sync_status'),

    # Standart /admin/ ishlatiladi
    path(SECRET_ADMIN_URL, admin.site.urls),
    
    # API endpoints
    path('api/v1/users/', include('users.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
