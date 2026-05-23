import os
import django
import sys

sys.path.append(r"c:\Users\0091\Documents\TezkorYukchiNew\backend_django")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from django.test import Client
from users.models import User

# Create a superuser to login
try:
    su = User.objects.create_superuser('testadmin_dummy', 'test@example.com', 'testpass')
except Exception:
    su = User.objects.get(username='testadmin_dummy')

client = Client()
client.login(username='testadmin_dummy', password='testpass')

response = client.get('/admin/users/user/?reg_day=4')
print("Status Code:", response.status_code)
if response.status_code == 500:
    print("500 ERROR CAUGHT!")
    # Render full HTML to a file to see traceback
    with open('scratch/500_error.html', 'w', encoding='utf-8') as f:
        f.write(response.content.decode('utf-8'))
else:
    print("No 500 error. The page rendered fine.")
