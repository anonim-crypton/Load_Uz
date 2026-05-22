from rest_framework import serializers
from .models import User, UserDevice

class LoginSerializer(serializers.Serializer):
    phone_number = serializers.CharField()
    password = serializers.CharField(write_only=True)
    device_name = serializers.CharField(required=False, default="Unknown Device")
    os_version = serializers.CharField(required=False, default="Unknown OS")

    def validate(self, data):
        # Qo'shimcha tekshiruvlar shu yerda bo'ladi
        return data

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'phone_number', 'first_name', 'last_name', 'is_active', 'registration_locked')
