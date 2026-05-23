from django.db import models
from django.contrib.auth.models import AbstractUser
import uuid

class User(AbstractUser):
    """
    Tezkor Yukchi Custom User Model
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    short_id = models.CharField(max_length=10, null=True, blank=True, verbose_name="ID raqam")
    phone_number = models.CharField(max_length=15, verbose_name="Telefon raqam")
    role = models.CharField(max_length=10, default='user', verbose_name="Rol")
    car_number = models.CharField(max_length=20, null=True, blank=True, verbose_name="Mashina raqami")
    car_owner_name = models.CharField(max_length=100, null=True, blank=True, verbose_name="Mashina egasi")
    car_owner_phone = models.CharField(max_length=15, null=True, blank=True, verbose_name="Mashina egasi tel")
    passport_number = models.CharField(max_length=20, null=True, blank=True, verbose_name="Pasport raqami")
    birth_date = models.CharField(max_length=20, null=True, blank=True, verbose_name="Tug'ilgan yili")
    registration_locked = models.BooleanField(default=False, help_text="Admin tomonidan ro'yxatdan o'tishni qulflash")
    myid_photo = models.ImageField(upload_to='myid_photos/', null=True, blank=True)
    is_deleted = models.BooleanField(default=False, verbose_name="O'chirilgan")
    
    # is_active field is already in AbstractUser, used for blocking
    
    class Meta:
        verbose_name = "Foydalanuvchi"
        verbose_name_plural = "Foydalanuvchilar"

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.phone_number})"

class SupportAdmin(User):
    class Meta:
        proxy = True
        verbose_name = "Support Admin"
        verbose_name_plural = "Support Adminlar"

class UserDevice(models.Model):
    """
    Model for tracking user devices and logins
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='devices')
    mongodb_id = models.CharField(max_length=50, null=True, blank=True, unique=True, verbose_name="MongoDB ID")
    device_id = models.CharField(max_length=255, default='', blank=True, verbose_name="Qurilma ID")
    device_name = models.CharField(max_length=255)
    os_version = models.CharField(max_length=100)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    location = models.CharField(max_length=255, default='', blank=True, verbose_name="Joylashuv")
    last_login = models.DateTimeField(auto_now=True)
    is_blocked = models.BooleanField(default=False, verbose_name="Bloklangan")
    is_logged_out = models.BooleanField(default=False, verbose_name="Tizimdan chiqarilgan")
    is_frozen = models.BooleanField(default=False, verbose_name="Muzlatilgan")
    
    class Meta:
        verbose_name = "Qurilma"
        verbose_name_plural = "Qurilmalar"
        ordering = ['-last_login']

    def __str__(self):
        return f"{self.user.phone_number} - {self.device_name}"

class Notification(models.Model):
    """
    Model for In-app and SMS notifications/ads
    """
    TYPE_CHOICES = (
        ('sms', 'SMS (Eskiz.uz)'),
        ('app', 'In-app Notification'),
        ('both', 'Ikkalasi ham'),
    )
    TARGET_CHOICES = (
        ('all', 'Barchaga'),
        ('drivers', 'Faqat Haydovchilarga'),
        ('clients', 'Faqat Mijozlarga'),
    )
    
    title = models.CharField(max_length=255)
    content = models.TextField()
    image_url = models.URLField(max_length=500, blank=True, null=True, help_text="Bildirishnoma rasmi manzili")
    target_group = models.CharField(max_length=20, choices=TARGET_CHOICES, default='all', help_text="Bildirishnoma kimlarga borishi")
    notification_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default='app')
    target_users = models.ManyToManyField(User, related_name='notifications', blank=True, help_text="Siz guruhni tanlasangiz, bu joyni bo'sh qoldiring")
    created_at = models.DateTimeField(auto_now_add=True)
    is_sent = models.BooleanField(default=False)

    class Meta:
        verbose_name = "Xabarnoma"
        verbose_name_plural = "Xabarnomalar"

    def __str__(self):
        return self.title

class Cargo(models.Model):
    """
    Model for Cargo orders and deliveries
    """
    STATUS_CHOICES = (
        ('pending', 'Kutilmoqda (Pending)'),
        ('transit', 'Yo\'lda (Transit)'),
        ('completed', 'Yetkazib berildi (Completed)'),
    )
    
    mongodb_id = models.CharField(max_length=50, null=True, blank=True, unique=True, verbose_name="MongoDB ID")
    is_deleted = models.BooleanField(default=False, verbose_name="O'chirilgan")
    from_city = models.CharField(max_length=100, verbose_name="Qayerdan")
    to_city = models.CharField(max_length=100, verbose_name="Qayerga")
    cargo_type = models.CharField(max_length=100, verbose_name="Yuk turi")
    cargo_weight = models.CharField(max_length=50, verbose_name="Yuk og'irligi")
    proposed_price = models.CharField(max_length=50, verbose_name="Taklif qilingan narx")
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending', verbose_name="Holati")
    
    client_phone = models.CharField(max_length=15, verbose_name="Mijoz telefoni")
    recipient_phone = models.CharField(max_length=15, null=True, blank=True, verbose_name="Qabul qiluvchi telefoni")
    client_name = models.CharField(max_length=100, null=True, blank=True, verbose_name="Mijoz ismi")
    
    driver_name = models.CharField(max_length=100, null=True, blank=True, verbose_name="Haydovchi ismi")
    driver_phone = models.CharField(max_length=15, null=True, blank=True, verbose_name="Haydovchi telefoni")
    driver_car_number = models.CharField(max_length=50, null=True, blank=True, verbose_name="Mashina raqami")
    driver_car_model = models.CharField(max_length=100, null=True, blank=True, verbose_name="Mashina modeli")
    driver_car_type = models.CharField(max_length=50, null=True, blank=True, verbose_name="Mashina turi")
    images = models.TextField(null=True, blank=True, verbose_name="Yuk rasmlari")
    
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Yaratilgan vaqt")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Yangilangan vaqt")

    def get_images_list(self):
        import json
        try:
            imgs = json.loads(self.images)
            if isinstance(imgs, list):
                # Ensure URLs point to NodeJS server
                full_imgs = []
                for img in imgs:
                    if isinstance(img, str) and img.startswith('/uploads/'):
                        full_imgs.append(f'http://127.0.0.1:3000{img}')
                    else:
                        full_imgs.append(img)
                return full_imgs
            return []
        except:
            return []

    def get_images_urls(self):
        images = self.get_images_list()
        urls = []
        for img in images:
            if img.startswith('http'):
                urls.append(img)
            elif img.startswith('/uploads/'):
                urls.append(f"http://127.0.0.1:3000{img}")
            elif img.startswith('data:image'):
                urls.append(img)
            else:
                urls.append(f'data:image/jpeg;base64,{img}')
        return urls

    class Meta:
        verbose_name = "Yuk buyurtmasi"
        verbose_name_plural = "Yuk buyurtmalari"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.cargo_type}: {self.from_city} -> {self.to_city} ({self.proposed_price})"

class Message(models.Model):
    """
    Model for Chat Messages between users
    """
    mongodb_id = models.CharField(max_length=50, null=True, blank=True, unique=True, verbose_name="MongoDB ID")
    chat_id = models.CharField(max_length=50)
    sender_phone = models.CharField(max_length=15)
    sender_name = models.CharField(max_length=100)
    receiver_phone = models.CharField(max_length=15)
    receiver_name = models.CharField(max_length=100)
    text = models.TextField(blank=True, default='')
    unread = models.BooleanField(default=True)
    language = models.CharField(max_length=10, blank=True, default='', verbose_name="Tanlangan til")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Xabar"
        verbose_name_plural = "Xabarlar"
        ordering = ['created_at']

    def __str__(self):
        return f"{self.sender_name} -> {self.receiver_name}: {self.text[:30]}"


class DeletedUser(User):
    class Meta:
        proxy = True
        verbose_name = "O'chirilgan Foydalanuvchi"
        verbose_name_plural = "O'chirilgan Foydalanuvchilar"


class DeletedCargo(Cargo):
    class Meta:
        proxy = True
        verbose_name = "O'chirilgan Yuk buyurtmasi"
        verbose_name_plural = "O'chirilgan Yuk buyurtmalari"


class Driver(User):
    class Meta:
        proxy = True
        verbose_name = "Haydovchi"
        verbose_name_plural = "Haydovchilar"

