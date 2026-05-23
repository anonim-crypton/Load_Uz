from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from .models import UserDevice
from .serializers import LoginSerializer
import logging

logger = logging.getLogger('security_audit')

class CustomLoginView(APIView):
    """
    Login view that captures device info and performs security checks
    """
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            phone_number = serializer.validated_data['phone_number']
            password = serializer.validated_data['password']
            
            user = authenticate(username=phone_number, password=password)
            
            # If not found, try looking for a support admin (who have a special username suffix)
            if not user:
                from .models import User
                try:
                    support_user = User.objects.get(phone_number=phone_number, role='support_admin')
                    if support_user.check_password(password):
                        user = support_user
                except User.DoesNotExist:
                    pass

            if user:
                if not user.is_active:
                    logger.warning(f"BLOCKED LOGIN ATTEMPT: User {phone_number} tried to login but is inactive.")
                    return Response({"error": "Sizning profilingiz bloklangan. Admin bilan bog'laning."}, 
                                    status=status.HTTP_403_FORBIDDEN)
                
                # Capture device info
                device_name = serializer.validated_data.get('device_name')
                os_version = serializer.validated_data.get('os_version')
                ip_address = request.META.get('REMOTE_ADDR')
                
                UserDevice.objects.update_or_create(
                    user=user,
                    device_name=device_name,
                    defaults={
                        'os_version': os_version,
                        'ip_address': ip_address
                    }
                )
                
                refresh = RefreshToken.for_user(user)
                logger.info(f"LOGIN SUCCESS: User {phone_number} logged in from {device_name} ({ip_address})")
                
                return Response({
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                    'user': {
                        'phone_number': user.phone_number,
                        'first_name': user.first_name,
                        'last_name': user.last_name,
                        'role': user.role
                    }
                })
            
            logger.warning(f"LOGIN FAILED: Invalid credentials for {phone_number}")
            return Response({"error": "Telefon raqam yoki parol noto'g'ri."}, status=status.HTTP_401_UNAUTHORIZED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


from django.http import JsonResponse
from django.contrib.admin.views.decorators import staff_member_required
import hashlib

@staff_member_required
def admin_sync_status_view(request):
    from users.admin import sync_mongodb_data
    from users.models import User, Cargo
    
    # 0. Ping NodeJS to set operator online status
    try:
        import requests
        requests.post('http://127.0.0.1:3000/api/admin/ping', timeout=1)
    except Exception:
        pass
        
    # 1. Sync from MongoDB
    sync_mongodb_data()
    
    # 2. Get current active/deleted states
    user_state = []
    for u in User.objects.filter(is_superuser=False).order_by('id').values('id', 'is_deleted', 'is_active', 'phone_number'):
        user_state.append(f"u_{u['id']}_{u['is_deleted']}_{u['is_active']}_{u['phone_number']}")
        
    cargo_state = []
    for c in Cargo.objects.all().order_by('id').values('id', 'is_deleted', 'status', 'proposed_price'):
        cargo_state.append(f"c_{c['id']}_{c['is_deleted']}_{c['status']}_{c['proposed_price']}")
        
    state_string = "|".join(user_state) + "||" + "|".join(cargo_state)
    state_hash = hashlib.md5(state_string.encode('utf-8')).hexdigest()
    
    return JsonResponse({
        'status': 'success',
        'hash': state_hash,
        'total_cargoes': Cargo.objects.filter(is_deleted=False).count(),
        'total_users': User.objects.filter(is_superuser=False, is_deleted=False, role='user').count(),
        'total_drivers': User.objects.filter(is_superuser=False, is_deleted=False, role='driver').count(),
        'deleted_cargoes_count': Cargo.objects.filter(is_deleted=True).count(),
        'deleted_users_count': User.objects.filter(is_superuser=False, is_deleted=True).count(),
    })

class AdminNotificationLogView(APIView):
    def post(self, request):
        from .models import Notification
        try:
            title = request.data.get('title', '')
            content = request.data.get('content', '')
            image_url = request.data.get('image_url', '')
            target_group = request.data.get('target_group', 'all')
            notification_type = request.data.get('notification_type', 'app')
            
            Notification.objects.create(
                title=title,
                content=content,
                image_url=image_url,
                target_group=target_group,
                notification_type=notification_type,
                is_sent=True
            )
            return Response({"success": True})
        except Exception as e:
            return Response({"error": str(e)}, status=400)
