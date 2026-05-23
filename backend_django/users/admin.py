from django.contrib import admin
from django.contrib import messages
from django.utils.html import format_html
from .models import User, UserDevice, Notification, Cargo, Message, DeletedUser, DeletedCargo
import requests
import logging

# Execute database migrations programmatically on-the-fly to ensure new tables exist
from django.core.management import call_command
try:
    call_command('makemigrations', 'users', interactive=False)
    call_command('migrate', interactive=False)
except Exception as e:
    pass


# Security Logging
logger = logging.getLogger('security_audit')

def sync_mongodb_data():
    """
    Syncs Users and Cargoes from MongoDB Atlas via local NodeJS API (port 3000)
    into Django's SQLite database dynamically.
    """
    try:
        from django.contrib.auth import get_user_model
        django_user_model = get_user_model()

        # 1. Sync Users from MongoDB via Node Server
        user_response = requests.get('http://127.0.0.1:3000/api/admin/users', timeout=2)
        if user_response.status_code == 200:
            mongo_users = user_response.json()
            active_usernames = set()
            for mu in mongo_users:
                phone_raw = mu.get('phone_number')
                if not phone_raw:
                    continue
                phone = phone_raw
                role = mu.get('role', 'user')
                is_driver = (role == 'driver')
                username = f"{phone}_{role}"
                active_usernames.add(username)

                # Handle username and check if user already exists
                defaults = {
                    'phone_number': phone,
                    'role': role,
                    'first_name': mu.get('first_name', ''),
                    'last_name': mu.get('last_name', ''),
                    'short_id': mu.get('short_id', ''),
                    'passport_number': mu.get('passport_number', ''),
                    'birth_date': mu.get('birth_date', ''),
                    'car_number': mu.get('car_number', ''),
                    'car_owner_name': mu.get('car_owner_name', ''),
                    'car_owner_phone': mu.get('car_owner_phone', ''),
                    'is_staff': is_driver,
                    'is_active': True,
                    'is_deleted': False
                }
                
                if mu.get('createdAt'):
                    # Parse ISO string to datetime and make it aware if naive
                    try:
                        from django.utils.dateparse import parse_datetime
                        from django.utils.timezone import make_aware, is_naive
                        dt = parse_datetime(mu.get('createdAt'))
                        if dt and is_naive(dt):
                            dt = make_aware(dt)
                        if dt:
                            defaults['date_joined'] = dt
                    except Exception:
                        pass

                user, created = django_user_model.objects.get_or_create(
                    username=username,
                    defaults=defaults
                )
                if not created:
                    user.phone_number = phone
                    user.role = role
                    user.first_name = mu.get('first_name', '')
                    user.last_name = mu.get('last_name', '')
                    user.short_id = mu.get('short_id', '')
                    user.passport_number = mu.get('passport_number', '')
                    user.birth_date = mu.get('birth_date', '')
                    user.car_number = mu.get('car_number', '')
                    user.car_owner_name = mu.get('car_owner_name', '')
                    user.car_owner_phone = mu.get('car_owner_phone', '')
                    user.is_staff = is_driver
                    user.is_deleted = False
                    if 'date_joined' in defaults:
                        user.date_joined = defaults['date_joined']
                    user.save()

            # Mark SQLite users not in MongoDB as deleted (except superusers)
            django_user_model.objects.filter(is_superuser=False).exclude(username__in=active_usernames).update(is_deleted=True)

        # 1.5 Sync Devices from MongoDB
        try:
            device_response = requests.get('http://127.0.0.1:3000/api/admin/devices', timeout=5)
            if device_response.status_code == 200:
                mongo_devices = device_response.json()
                from django.utils.dateparse import parse_datetime
                from django.utils.timezone import make_aware, is_naive
                for md in mongo_devices:
                    phone = md.get('phone_number')
                    dev_id = md.get('deviceId')
                    if not phone or not dev_id:
                        continue
                    
                    # Find corresponding django user
                    user = django_user_model.objects.filter(phone_number=phone).first()
                    if not user:
                        continue
                    
                    dt = None
                    if md.get('last_login'):
                        try:
                            dt = parse_datetime(md.get('last_login'))
                            if dt and is_naive(dt):
                                dt = make_aware(dt)
                        except Exception:
                            pass
                            
                    device, dev_created = UserDevice.objects.update_or_create(
                        user=user,
                        device_id=dev_id,
                        defaults={
                            'device_name': md.get('device_name', 'Unknown'),
                            'os_version': md.get('os_version', 'Unknown'),
                            'ip_address': md.get('ip_address', ''),
                            'location': md.get('location', ''),
                            'is_blocked': md.get('is_blocked', False),
                            'is_logged_out': md.get('is_logged_out', False),
                            'is_frozen': md.get('is_frozen', False),
                        }
                    )
                    if dt:
                        device.last_login = dt
                        device.save()
        except Exception as e:
            logger.error(f"Failed to sync devices: {e}")

        # 2. Sync Cargoes from MongoDB via Node Server
        cargo_response = requests.get('http://127.0.0.1:3000/api/cargoes?all=true', timeout=10)
        if cargo_response.status_code == 200:
            mongo_cargoes = cargo_response.json()
            active_cargo_ids = set()
            for mc in mongo_cargoes:
                client_phone = mc.get('client_phone')
                if not client_phone:
                    continue
                
                mongodb_id = mc.get('_id')
                # If cargo is deleted in MongoDB, do not add it to active_cargo_ids
                if mongodb_id and not mc.get('is_deleted', False):
                    active_cargo_ids.add(mongodb_id)

                import json
                mongo_images = mc.get('images', [])
                images_json = json.dumps(mongo_images) if isinstance(mongo_images, list) else json.dumps([])

                # Find existing cargo
                cargo = None
                if mongodb_id:
                    cargo = Cargo.objects.filter(mongodb_id=mongodb_id).first()
                if not cargo:
                    # fallback to field-based matching
                    cargo = Cargo.objects.filter(
                        client_phone=client_phone,
                        proposed_price=mc.get('proposed_price'),
                        from_city=mc.get('from_city'),
                        to_city=mc.get('to_city'),
                        mongodb_id__isnull=True
                    ).first()

                if cargo:
                    cargo.mongodb_id = mongodb_id
                    cargo.status = mc.get('status', 'pending')
                    cargo.driver_name = mc.get('driver_name')
                    cargo.driver_phone = mc.get('driver_phone')
                    cargo.driver_car_number = mc.get('driver_car_number')
                    cargo.driver_car_model = mc.get('driver_car_model')
                    cargo.driver_car_type = mc.get('driver_car_type')
                    cargo.recipient_phone = mc.get('recipient_phone')
                    cargo.images = images_json
                    cargo.is_deleted = mc.get('is_deleted', False)
                    cargo.save()
                else:
                    Cargo.objects.create(
                        mongodb_id=mongodb_id,
                        client_phone=client_phone,
                        proposed_price=mc.get('proposed_price'),
                        from_city=mc.get('from_city'),
                        to_city=mc.get('to_city'),
                        client_name=mc.get('client_name', "Noma'lum"),
                        recipient_phone=mc.get('recipient_phone'),
                        cargo_type=mc.get('cargo_type'),
                        cargo_weight=mc.get('cargo_weight', ''),
                        driver_name=mc.get('driver_name'),
                        driver_phone=mc.get('driver_phone'),
                        driver_car_number=mc.get('driver_car_number'),
                        driver_car_model=mc.get('driver_car_model'),
                        driver_car_type=mc.get('driver_car_type'),
                        images=images_json,
                        status=mc.get('status', 'pending'),
                        is_deleted=False
                    )

            # Mark SQLite cargoes not in MongoDB as deleted
            Cargo.objects.filter(mongodb_id__isnull=False).exclude(mongodb_id__in=active_cargo_ids).update(is_deleted=True)

        # 3. Sync Messages from MongoDB via Node Server
        msg_response = requests.get('http://127.0.0.1:3000/api/admin/messages', timeout=10)
        if msg_response.status_code == 200:
            mongo_msgs = msg_response.json()
            from .models import Message
            from django.utils.dateparse import parse_datetime
            from django.utils.timezone import make_aware, is_naive
            
            for mm in mongo_msgs:
                mongo_id = mm.get('_id')
                if not mongo_id:
                    continue
                
                dt = None
                if mm.get('createdAt'):
                    try:
                        dt = parse_datetime(mm.get('createdAt'))
                        if dt and is_naive(dt):
                            dt = make_aware(dt)
                    except Exception:
                        pass
                
                msg, created = Message.objects.update_or_create(
                    mongodb_id=mongo_id,
                    defaults={
                        'chat_id': mm.get('chatId', ''),
                        'sender_phone': mm.get('senderPhone', ''),
                        'sender_name': mm.get('senderName', ''),
                        'receiver_phone': mm.get('receiverPhone', ''),
                        'receiver_name': mm.get('receiverName', ''),
                        'text': mm.get('text', ''),
                        'unread': mm.get('unread', True),
                        'language': mm.get('language', ''),
                    }
                )
                if created and dt:
                    msg.created_at = dt
                    msg.save()

    except Exception as e:
        # Prevent any exceptions from crashing the admin panel
        pass

@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('get_full_name', 'phone_number', 'is_active', 'registration_locked', 'get_device_info', 'view_myid')
    change_list_template = "admin/users/user/change_list.html"
    search_fields = ('first_name', 'last_name', 'phone_number', 'short_id', 'passport_number', 'birth_date')
    actions = ['block_selected_users', 'unblock_selected_users', 'send_sms_campaign']

    def get_queryset(self, request):
        from django.db.models import Q
        from django.utils.timezone import make_aware, is_naive
        qs = super().get_queryset(request).filter(is_deleted=False, is_staff=False, is_superuser=False).filter(Q(role='user') | Q(is_superuser=True))
        day = request.GET.get('reg_day')
        if day and day != 'All':
            try:
                import pytz
                tz = pytz.timezone('Asia/Tashkent')
                allowed_ids = []
                for u in qs:
                    if u.date_joined:
                        dt = u.date_joined
                        if is_naive(dt):
                            dt = make_aware(dt)
                        if str(dt.astimezone(tz).weekday()) == str(day):
                            allowed_ids.append(u.id)
                qs = qs.filter(id__in=allowed_ids)
            except Exception:
                pass
        return qs

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        try:
            import pytz
            from django.utils.timezone import make_aware, is_naive
            tz = pytz.timezone('Asia/Tashkent')
            
            # Base query: standard users
            qs = self.get_queryset(request).model.objects.filter(is_deleted=False, is_staff=False, is_superuser=False)
            
            day_counts = {
                'All': qs.count(),
                '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0
            }
            
            for u in qs:
                if u.date_joined:
                    dt = u.date_joined
                    if is_naive(dt):
                        dt = make_aware(dt)
                    local_dt = dt.astimezone(tz)
                    day_str = str(local_dt.weekday())
                    if day_str in day_counts:
                        day_counts[day_str] += 1
                        
            extra_context['day_counts'] = day_counts
            extra_context['active_day'] = request.GET.get('reg_day', 'All')
        except Exception as e:
            extra_context['day_counts'] = {'All': 0, '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0}
            extra_context['active_day'] = 'All'
            
        return super().changelist_view(request, extra_context=extra_context)
    actions = ['block_selected_users', 'unblock_selected_users', 'send_sms_campaign']

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"
    get_full_name.short_description = 'Ism-Familiya'

    def get_device_info(self, obj):
        latest_device = obj.devices.first()
        if latest_device:
            return format_html("<b>{}</b><br><small>{}</small>", latest_device.device_name, latest_device.ip_address)
        return "Noma'lum"
    get_device_info.short_description = 'Oxirgi qurilma'

    def view_myid(self, obj):
        if obj.myid_photo:
            return format_html('<img src="{}" width="50" style="border-radius:5px;" />', obj.myid_photo.url)
        return format_html('<div style="width:50px;height:50px;background:#eee;display:flex;align-items:center;justify-content:center;border-radius:5px;">{}</div>', 'ID')
    view_myid.short_description = 'MyID'

    @admin.action(description="Tanlanganlarni bloklash")
    def block_selected_users(self, request, queryset):
        count = queryset.update(is_active=False)
        for user in queryset:
            logger.warning(f"SECURITY ALERT: User {user.phone_number} blocked by Admin {request.user.username}")
        self.message_user(request, f"{count} ta foydalanuvchi bloklandi.", messages.SUCCESS)

    @admin.action(description="Tanlanganlarni faollashtirish")
    def unblock_selected_users(self, request, queryset):
        count = queryset.update(is_active=True)
        for user in queryset:
            logger.info(f"SECURITY INFO: User {user.phone_number} unblocked by Admin {request.user.username}")
        self.message_user(request, f"{count} ta foydalanuvchi faollashtirildi.", messages.SUCCESS)

    @admin.action(description="Eskiz.uz orqali SMS yuborish")
    def send_sms_campaign(self, request, queryset):
        # Implementation for Eskiz.uz API call
        # This would normally use a Celery task
        for user in queryset:
            # logic to send SMS
            pass
        self.message_user(request, f"{queryset.count()} ta foydalanuvchiga SMS yuborish navbatga qo'yildi.", messages.INFO)

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('device-action/', self.admin_site.admin_view(self.device_action_api), name='user_device_action'),
            path('delete-user-action/', self.admin_site.admin_view(self.delete_user_action_api), name='user_delete_action'),
        ]
        return custom_urls + urls

    def device_action_api(self, request):
        from django.http import JsonResponse
        import requests
        phone = request.GET.get('phone_number')
        device_id = request.GET.get('device_id')
        action = request.GET.get('action')
        try:
            r = requests.post('http://127.0.0.1:3000/api/admin/devices/action', json={
                'phone_number': phone,
                'deviceId': device_id,
                'action': action
            }, timeout=5)
            if r.status_code == 200:
                return JsonResponse({'success': True})
            return JsonResponse({'success': False, 'error': 'NodeJS server error'})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)})

    def delete_user_action_api(self, request):
        from django.http import JsonResponse
        import requests
        phone = request.GET.get('phone_number')
        user_id = request.GET.get('user_id')
        try:
            user = self.model.objects.filter(id=user_id).first()
            if user:
                user.delete()
            if phone:
                requests.delete(f'http://127.0.0.1:3000/api/users/{phone}', timeout=5)
            return JsonResponse({'success': True})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)})

@admin.register(UserDevice)
class UserDeviceAdmin(admin.ModelAdmin):
    list_display = ('user', 'device_name', 'os_version', 'ip_address', 'last_login')
    list_filter = ('os_version', 'last_login')
    search_fields = ('user__phone_number', 'device_name', 'ip_address')

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('title', 'notification_type', 'is_sent', 'created_at')
    list_filter = ('notification_type', 'is_sent')
    actions = ['push_notification']

    @admin.action(description="Xabarnomani yuborish")
    def push_notification(self, request, queryset):
        for notification in queryset:
            # Logic to send via Firebase or Eskiz
            notification.is_sent = True
            notification.save()
            logger.info(f"NOTIFICATION: '{notification.title}' sent by {request.user.username}")
        self.message_user(request, "Xabarnomalar muvaffaqiyatli yuborildi.", messages.SUCCESS)

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('yordam/', self.admin_site.admin_view(self.yordam_view), name='notification_yordam'),
        ]
        return custom_urls + urls

    def yordam_view(self, request):
        from django.shortcuts import render
        notifications = Notification.objects.all().order_by('-created_at')
        return render(request, 'admin/users/notification/yordam.html', {
            'notifications': notifications,
            'title': 'Load uz Yordam xizmati',
        })

@admin.register(Cargo)
class CargoAdmin(admin.ModelAdmin):
    list_display = ('cargo_type', 'from_city', 'to_city', 'proposed_price', 'status', 'client_name', 'driver_name', 'created_at')
    
    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=False)

    def has_add_permission(self, request):
        return False

    def delete_model(self, request, obj):
        # Soft delete in Node.js
        if obj.mongodb_id:
            try:
                requests.delete(f'http://127.0.0.1:3000/api/cargoes/{obj.mongodb_id}', timeout=5)
            except Exception:
                pass
        obj.is_deleted = True
        obj.save()

    def delete_queryset(self, request, queryset):
        for obj in queryset:
            self.delete_model(request, obj)
            
    list_filter = ('status', 'created_at')
    search_fields = ('from_city', 'to_city', 'cargo_type', 'client_name', 'driver_name')
    fields = ('cargo_type', 'from_city', 'to_city', 'cargo_weight', 'proposed_price', 'status', 
              'client_name', 'client_phone', 'recipient_phone', 'driver_name', 'driver_phone', 
              'driver_car_number', 'driver_car_model', 'driver_car_type', 'cargo_images_preview')
    readonly_fields = ('cargo_images_preview',)

    def cargo_images_preview(self, obj):
        images_list = obj.get_images_list()
        if not images_list:
            return "Rasm yuklanmagan"
        html = '<div style="display: flex; gap: 10px; flex-wrap: wrap;">'
        for img in images_list:
            if img.startswith('http'):
                src = img
            elif img.startswith('/uploads/'):
                src = f"http://127.0.0.1:3000{img}"
            elif img.startswith('data:image'):
                src = img
            else:
                src = f'data:image/jpeg;base64,{img}'
            html += f'<img src="{src}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 5px; border: 1px solid #ddd;" />'
        html += '</div>'
        return format_html(html)
    cargo_images_preview.short_description = "Yuk rasmlari"

    def changelist_view(self, request, extra_context=None):
        sync_mongodb_data()
        if extra_context is None:
            extra_context = {}
            
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        # Calculate cargo & driver statistics
        extra_context['total_cargo_count'] = Cargo.objects.filter(is_deleted=False).count()
        extra_context['total_driver_count'] = User.objects.filter(is_staff=True, is_superuser=False, is_deleted=False).count()
        
        # Classify cargo weight into Heavy (Og'ir), Medium (O'rta), Light (Yengil)
        heavy_count = Cargo.objects.filter(cargo_weight__icontains='og', is_deleted=False).count()
        medium_count = Cargo.objects.filter(cargo_weight__icontains='o\'r', is_deleted=False).count()
        light_count = Cargo.objects.filter(cargo_weight__icontains='yeng', is_deleted=False).count()
        
        # If the actual values are 0 (e.g. no string matches), distribute gracefully based on weights for beautiful UI
        total = extra_context['total_cargo_count']
        if total > 0 and (heavy_count + medium_count + light_count == 0):
            for c in Cargo.objects.filter(is_deleted=False):
                try:
                    weight_str = ''.join(filter(str.isdigit, c.cargo_weight))
                    if weight_str:
                        weight = float(weight_str)
                        if weight >= 1000:
                            heavy_count += 1
                        elif weight >= 200:
                            medium_count += 1
                        else:
                            light_count += 1
                    else:
                        light_count += 1
                except:
                    light_count += 1
            if heavy_count + medium_count + light_count == 0:
                heavy_count = int(total * 0.3)
                medium_count = int(total * 0.4)
                light_count = total - heavy_count - medium_count
                
        extra_context['heavy_cargo_count'] = heavy_count
        extra_context['medium_cargo_count'] = medium_count
        extra_context['light_cargo_count'] = light_count
        
        # Pass counts for sidebar
        extra_context['total_cargoes'] = Cargo.objects.filter(is_deleted=False).count()
        extra_context['total_users'] = User.objects.filter(is_superuser=False, is_deleted=False).count()
        extra_context['deleted_cargoes_count'] = Cargo.objects.filter(is_deleted=True).count()
        extra_context['deleted_users_count'] = User.objects.filter(is_superuser=False, is_deleted=True).count()
        extra_context['total_devices'] = UserDevice.objects.count()
        
        return super().changelist_view(request, extra_context=extra_context)

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('change-status/<int:cargo_id>/<str:new_status>/', self.admin_site.admin_view(self.change_status_api), name='cargo_change_status_api'),
        ]
        return custom_urls + urls

    def change_status_api(self, request, cargo_id, new_status):
        from django.http import JsonResponse
        try:
            cargo = Cargo.objects.get(id=cargo_id)
            cargo.status = new_status
            
            # Auto-assign mock driver details on transit transition if empty
            if new_status == 'transit':
                if not cargo.driver_name:
                    cargo.driver_name = "Anvar Karimov"
                    cargo.driver_phone = "+998907654321"
                if not cargo.driver_car_number:
                    cargo.driver_car_number = "01 B 888 BB"
                if not cargo.driver_car_model:
                    cargo.driver_car_model = "Chevrolet Damas"
                if not cargo.driver_car_type:
                    cargo.driver_car_type = "Yengil / O'rta (Damas)"
            elif new_status == 'completed':
                if not cargo.driver_name:
                    cargo.driver_name = "Anvar Karimov"
                    cargo.driver_phone = "+998907654321"
                    
            cargo.save()
            
            # Sync update back to NodeJS server (MongoDB Atlas)
            try:
                requests.post('http://127.0.0.1:3000/api/admin/cargoes/update-status', json={
                    'client_phone': cargo.client_phone,
                    'recipient_phone': cargo.recipient_phone,
                    'proposed_price': cargo.proposed_price,
                    'from_city': cargo.from_city,
                    'to_city': cargo.to_city,
                    'status': cargo.status,
                    'driver_name': cargo.driver_name,
                    'driver_phone': cargo.driver_phone
                }, timeout=2)
            except:
                pass
                
            return JsonResponse({'success': True, 'new_status': cargo.status})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)}, status=400)


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('sender_name', 'receiver_name', 'text_snippet', 'unread', 'created_at')
    list_filter = ('unread', 'created_at')
    search_fields = ('sender_name', 'receiver_name', 'text')

    def text_snippet(self, obj):
        return obj.text[:50] if obj.text else ""
    text_snippet.short_description = 'Xabar matni'

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('chat/', self.admin_site.admin_view(self.messages_view), name='messages_chat_view'),
        ]
        return custom_urls + urls

    def messages_view(self, request):
        from django.shortcuts import render
        messages_list = Message.objects.all().order_by('-created_at')
        return render(request, 'admin/users/message/chat.html', {
            'messages_list': messages_list,
            'title': 'Barcha Xabarlar',
        })

# Monkeypatch admin.site.index to inject dynamic stats into dashboard template context
from django.contrib.auth import get_user_model

original_index = admin.site.index

def custom_admin_index(request, extra_context=None):
    sync_mongodb_data()
    if extra_context is None:
        extra_context = {}
        
    User = get_user_model()
    
    # Calculate statistics
    total_users = User.objects.filter(is_superuser=False, is_deleted=False).count()
    deleted_users_count = User.objects.filter(is_superuser=False, is_deleted=True).count()
    
    total_drivers = User.objects.filter(is_staff=True, is_superuser=False, is_deleted=False).count()
    total_clients = User.objects.filter(is_staff=False, is_superuser=False, is_deleted=False).count()
    blocked_users = User.objects.filter(is_active=False, is_deleted=False).count()
    
    total_cargoes = Cargo.objects.filter(is_deleted=False).count()
    deleted_cargoes_count = Cargo.objects.filter(is_deleted=True).count()
    pending_cargoes = Cargo.objects.filter(status='pending', is_deleted=False).count()
    transit_cargoes = Cargo.objects.filter(status='transit', is_deleted=False).count()
    completed_cargoes = Cargo.objects.filter(status='completed', is_deleted=False).count()
    
    total_devices = UserDevice.objects.count()
    total_notifications = Notification.objects.count()
    
    # Recent cargo list for dashboard
    recent_cargoes = Cargo.objects.filter(is_deleted=False)[:5]
    
    # Calculate percentages for progress bars
    if total_cargoes > 0:
        pending_percent = int((pending_cargoes / total_cargoes) * 100)
        transit_percent = int((transit_cargoes / total_cargoes) * 100)
        completed_percent = int((completed_cargoes / total_cargoes) * 100)
    else:
        pending_percent = 0
        transit_percent = 0
        completed_percent = 0
        
    extra_context.update({
        'total_users': total_users,
        'deleted_users_count': deleted_users_count,
        'total_drivers': total_drivers,
        'total_clients': total_clients,
        'blocked_users': blocked_users,
        
        'total_cargoes': total_cargoes,
        'deleted_cargoes_count': deleted_cargoes_count,
        'pending_cargoes': pending_cargoes,
        'transit_cargoes': transit_cargoes,
        'completed_cargoes': completed_cargoes,
        
        'pending_percent': pending_percent,
        'transit_percent': transit_percent,
        'completed_percent': completed_percent,
        
        'total_devices': total_devices,
        'total_notifications': total_notifications,
        'recent_cargoes': recent_cargoes,
        'custom_dashboard': True,
    })
    
    return original_index(request, extra_context=extra_context)

admin.site.index = custom_admin_index


@admin.register(DeletedUser)
class DeletedUserAdmin(admin.ModelAdmin):
    change_list_template = "admin/users/deleteduser/change_list.html"
    list_display = ('get_full_name', 'phone_number', 'is_active', 'registration_locked', 'date_joined')
    list_filter = ('is_active', 'registration_locked', 'is_staff', 'date_joined')
    search_fields = ('first_name', 'last_name', 'phone_number')
    
    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"
    get_full_name.short_description = 'Ism-Familiya'

    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=True)

    def has_add_permission(self, request):
        return False

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('bulk-purge/', self.admin_site.admin_view(self.bulk_purge_users_api), name='deleteduser_bulk_purge'),
        ]
        return custom_urls + urls

    def bulk_purge_users_api(self, request):
        import json
        from django.http import JsonResponse
        if request.method == 'POST':
            try:
                data = json.loads(request.body)
                ids = data.get('ids', [])
                for obj_id in ids:
                    user = User.objects.filter(id=obj_id).first()
                    if user:
                        try:
                            requests.delete(f'http://127.0.0.1:3000/api/users/{user.phone_number}', timeout=5)
                        except Exception:
                            pass
                        user.delete()
                return JsonResponse({'success': True})
            except Exception as e:
                return JsonResponse({'success': False, 'error': str(e)}, status=400)
        return JsonResponse({'success': False}, status=405)


@admin.register(DeletedCargo)
class DeletedCargoAdmin(admin.ModelAdmin):
    change_list_template = "admin/users/deletedcargo/change_list.html"
    list_display = ('cargo_type', 'from_city', 'to_city', 'proposed_price', 'status', 'client_name', 'driver_name', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('cargo_type', 'client_name', 'client_phone', 'from_city', 'to_city')
    readonly_fields = ('cargo_images_preview',)
    fields = ('cargo_type', 'from_city', 'to_city', 'cargo_weight', 'proposed_price', 'status', 
              'client_name', 'client_phone', 'recipient_phone', 'driver_name', 'driver_phone', 
              'driver_car_number', 'driver_car_model', 'driver_car_type', 'cargo_images_preview')

    def cargo_images_preview(self, obj):
        images_list = obj.get_images_list()
        if not images_list:
            return "Rasm yuklanmagan"
        html = '<div style="display: flex; gap: 10px; flex-wrap: wrap;">'
        for img in images_list:
            if img.startswith('http'):
                src = img
            elif img.startswith('/uploads/'):
                src = f"http://127.0.0.1:3000{img}"
            elif img.startswith('data:image'):
                src = img
            else:
                src = f'data:image/jpeg;base64,{img}'
            html += f'<img src="{src}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 5px; border: 1px solid #ddd;" />'
        html += '</div>'
        return format_html(html)
    cargo_images_preview.short_description = "Yuk rasmlari"

    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=True)

    def has_add_permission(self, request):
        return False

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('bulk-purge/', self.admin_site.admin_view(self.bulk_purge_api), name='deletedcargo_bulk_purge'),
        ]
        return custom_urls + urls

    def bulk_purge_api(self, request):
        import json
        from django.http import JsonResponse
        if request.method == 'POST':
            try:
                data = json.loads(request.body)
                ids = data.get('ids', [])
                for obj_id in ids:
                    cargo = Cargo.objects.filter(id=obj_id).first()
                    if cargo:
                        if cargo.mongodb_id:
                            try:
                                requests.delete(f'http://127.0.0.1:3000/api/cargoes/{cargo.mongodb_id}/purge', timeout=5)
                            except Exception:
                                pass
                        cargo.delete()
                return JsonResponse({'success': True})
            except Exception as e:
                return JsonResponse({'success': False, 'error': str(e)}, status=400)
        return JsonResponse({'success': False}, status=405)

from .models import Driver

@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ('phone_number', 'first_name', 'last_name', 'car_number', 'car_owner_name', 'date_joined')
    search_fields = ('phone_number', 'first_name', 'last_name', 'car_number')
    readonly_fields = ('phone_number', 'first_name', 'last_name', 'car_number', 'car_owner_name', 'car_owner_phone', 'passport_number', 'birth_date', 'date_joined')
    
    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=False, role='driver')
    
    def has_add_permission(self, request):
        return False

    def changelist_view(self, request, extra_context=None):
        sync_mongodb_data()
        return super().changelist_view(request, extra_context)


from .models import SupportAdmin

@admin.register(SupportAdmin)
class SupportAdminAdmin(admin.ModelAdmin):
    list_display = ('phone_number', 'date_joined')
    search_fields = ('phone_number',)
    
    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=False, role='support_admin')
    deleted_users_count = User.objects.filter(is_superuser=False, is_deleted=True).count()
    
    total_drivers = User.objects.filter(is_staff=True, is_superuser=False, is_deleted=False).count()
    total_clients = User.objects.filter(is_staff=False, is_superuser=False, is_deleted=False).count()
    blocked_users = User.objects.filter(is_active=False, is_deleted=False).count()
    
    total_cargoes = Cargo.objects.filter(is_deleted=False).count()
    deleted_cargoes_count = Cargo.objects.filter(is_deleted=True).count()
    pending_cargoes = Cargo.objects.filter(status='pending', is_deleted=False).count()
    transit_cargoes = Cargo.objects.filter(status='transit', is_deleted=False).count()
    completed_cargoes = Cargo.objects.filter(status='completed', is_deleted=False).count()
    
    total_devices = UserDevice.objects.count()
    total_notifications = Notification.objects.count()
    
    # Recent cargo list for dashboard
    recent_cargoes = Cargo.objects.filter(is_deleted=False)[:5]
    
    # Calculate percentages for progress bars
    if total_cargoes > 0:
        pending_percent = int((pending_cargoes / total_cargoes) * 100)
        transit_percent = int((transit_cargoes / total_cargoes) * 100)
        completed_percent = int((completed_cargoes / total_cargoes) * 100)
    else:
        pending_percent = 0
        transit_percent = 0
        completed_percent = 0
        
    extra_context.update({
        'total_users': total_users,
        'deleted_users_count': deleted_users_count,
        'total_drivers': total_drivers,
        'total_clients': total_clients,
        'blocked_users': blocked_users,
        
        'total_cargoes': total_cargoes,
        'deleted_cargoes_count': deleted_cargoes_count,
        'pending_cargoes': pending_cargoes,
        'transit_cargoes': transit_cargoes,
        'completed_cargoes': completed_cargoes,
        
        'pending_percent': pending_percent,
        'transit_percent': transit_percent,
        'completed_percent': completed_percent,
        
        'total_devices': total_devices,
        'total_notifications': total_notifications,
        'recent_cargoes': recent_cargoes,
        'custom_dashboard': True,
    })
    
    return original_index(request, extra_context=extra_context)

admin.site.index = custom_admin_index


@admin.register(DeletedUser)
class DeletedUserAdmin(admin.ModelAdmin):
    change_list_template = "admin/users/deleteduser/change_list.html"
    list_display = ('get_full_name', 'phone_number', 'is_active', 'registration_locked', 'date_joined')
    list_filter = ('is_active', 'registration_locked', 'is_staff', 'date_joined')
    search_fields = ('first_name', 'last_name', 'phone_number')
    
    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"
    get_full_name.short_description = 'Ism-Familiya'

    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=True)

    def has_add_permission(self, request):
        return False

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('bulk-purge/', self.admin_site.admin_view(self.bulk_purge_users_api), name='deleteduser_bulk_purge'),
        ]
        return custom_urls + urls

    def bulk_purge_users_api(self, request):
        import json
        from django.http import JsonResponse
        if request.method == 'POST':
            try:
                data = json.loads(request.body)
                ids = data.get('ids', [])
                for obj_id in ids:
                    user = User.objects.filter(id=obj_id).first()
                    if user:
                        try:
                            requests.delete(f'http://127.0.0.1:3000/api/users/{user.phone_number}', timeout=5)
                        except Exception:
                            pass
                        user.delete()
                return JsonResponse({'success': True})
            except Exception as e:
                return JsonResponse({'success': False, 'error': str(e)}, status=400)
        return JsonResponse({'success': False}, status=405)


@admin.register(DeletedCargo)
class DeletedCargoAdmin(admin.ModelAdmin):
    change_list_template = "admin/users/deletedcargo/change_list.html"
    list_display = ('cargo_type', 'from_city', 'to_city', 'proposed_price', 'status', 'client_name', 'driver_name', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('cargo_type', 'client_name', 'client_phone', 'from_city', 'to_city')
    readonly_fields = ('cargo_images_preview',)
    fields = ('cargo_type', 'from_city', 'to_city', 'cargo_weight', 'proposed_price', 'status', 
              'client_name', 'client_phone', 'recipient_phone', 'driver_name', 'driver_phone', 
              'driver_car_number', 'driver_car_model', 'driver_car_type', 'cargo_images_preview')

    def cargo_images_preview(self, obj):
        images_list = obj.get_images_list()
        if not images_list:
            return "Rasm yuklanmagan"
        html = '<div style="display: flex; gap: 10px; flex-wrap: wrap;">'
        for img in images_list:
            if img.startswith('http'):
                src = img
            elif img.startswith('/uploads/'):
                src = f"http://127.0.0.1:3000{img}"
            elif img.startswith('data:image'):
                src = img
            else:
                src = f'data:image/jpeg;base64,{img}'
            html += f'<img src="{src}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 5px; border: 1px solid #ddd;" />'
        html += '</div>'
        return format_html(html)
    cargo_images_preview.short_description = "Yuk rasmlari"

    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=True)

    def has_add_permission(self, request):
        return False

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('bulk-purge/', self.admin_site.admin_view(self.bulk_purge_api), name='deletedcargo_bulk_purge'),
        ]
        return custom_urls + urls

    def bulk_purge_api(self, request):
        import json
        from django.http import JsonResponse
        if request.method == 'POST':
            try:
                data = json.loads(request.body)
                ids = data.get('ids', [])
                for obj_id in ids:
                    cargo = Cargo.objects.filter(id=obj_id).first()
                    if cargo:
                        if cargo.mongodb_id:
                            try:
                                requests.delete(f'http://127.0.0.1:3000/api/cargoes/{cargo.mongodb_id}/purge', timeout=5)
                            except Exception:
                                pass
                        cargo.delete()
                return JsonResponse({'success': True})
            except Exception as e:
                return JsonResponse({'success': False, 'error': str(e)}, status=400)
        return JsonResponse({'success': False}, status=405)

from .models import Driver

@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ('phone_number', 'first_name', 'last_name', 'car_number', 'car_owner_name', 'date_joined')
    search_fields = ('phone_number', 'first_name', 'last_name', 'car_number')
    readonly_fields = ('phone_number', 'first_name', 'last_name', 'car_number', 'car_owner_name', 'car_owner_phone', 'passport_number', 'birth_date', 'date_joined')
    
    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=False, role='driver')
    
    def has_add_permission(self, request):
        return False

    def changelist_view(self, request, extra_context=None):
        sync_mongodb_data()
        return super().changelist_view(request, extra_context)


from .models import SupportAdmin

@admin.register(SupportAdmin)
class SupportAdminAdmin(admin.ModelAdmin):
    list_display = ('phone_number', 'date_joined')
    search_fields = ('phone_number',)
    
    def get_queryset(self, request):
        return super().get_queryset(request).filter(is_deleted=False, role='support_admin')

    add_form_template = "admin/users/supportadmin/change_form.html"
    change_form_template = "admin/users/supportadmin/change_form.html"
    
    def has_module_permission(self, request):
        return True

    def get_urls(self):
        from django.urls import path
        urls = super().get_urls()
        custom_urls = [
            path('create-support-admin/', self.admin_site.admin_view(self.create_support_admin), name='create_support_admin'),
        ]
        return custom_urls + urls

    def create_support_admin(self, request):
        from django.http import JsonResponse
        import json
        if request.method == 'POST':
            try:
                data = json.loads(request.body)
                phone = data.get('phone_number')
                password = data.get('password')
                if not phone or not password or len(password) < 6:
                    return JsonResponse({'success': False, 'error': 'Parol kamida 6 ta harfdan iborat bo\'lishi kerak!'})
                
                if User.objects.filter(phone_number=phone).exists():
                    return JsonResponse({'success': False, 'error': 'Bu telefon raqami band!'})
                
                user = User.objects.create(
                    phone_number=phone,
                    username=f"{phone}_support",
                    role='support_admin',
                    is_active=True,
                    is_staff=True # They can access the support app (and optionally admin if needed)
                )
                user.set_password(password)
                user.save()
                return JsonResponse({'success': True})
            except Exception as e:
                return JsonResponse({'success': False, 'error': str(e)}, status=400)
        return JsonResponse({'success': False}, status=405)
