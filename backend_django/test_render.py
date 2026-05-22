import os
import django
from django.test import RequestFactory
from django.contrib.auth import get_user_model
from django.urls import reverse

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

User = get_user_model()
admin_user = User.objects.filter(is_superuser=True).first()
if not admin_user:
    # Create a temporary admin user for the test
    admin_user = User.objects.create_superuser(phone_number='+998900000000', password='password123')

factory = RequestFactory()
request = factory.get('/admin/users/cargo/')
request.user = admin_user

from django.contrib.admin.sites import site
cargo_admin = site._registry.get(django.apps.apps.get_model('users', 'Cargo'))

try:
    response = cargo_admin.changelist_view(request)
    print("STATUS CODE:", response.status_code)
    if hasattr(response, 'render'):
        response.render()
        print("RENDER SUCCESSFUL!")
    else:
        print("Response already rendered.")
except Exception as e:
    import traceback
    traceback.print_exc()
