import os
import django
import sys

# Append the backend directory so that 'core' and 'users' can be imported
sys.path.append(r"c:\Users\0091\Documents\TezkorYukchiNew\backend_django")

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from users.models import User
qs = User.objects.filter(is_deleted=False, is_staff=False, is_superuser=False)
allowed_ids = []
import pytz
tz = pytz.timezone('Asia/Tashkent')
print("Total users:", qs.count())
for u in qs:
    if u.date_joined:
        try:
            if str(u.date_joined.astimezone(tz).weekday()) == '4':
                allowed_ids.append(u.id)
        except Exception as e:
            print("Error on user", u.id, e)

print("Allowed IDs count:", len(allowed_ids))
try:
    print("Filtered count:", qs.filter(id__in=allowed_ids).count())
except Exception as e:
    print("DB error:", e)
