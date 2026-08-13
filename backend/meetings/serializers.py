from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Meeting

User = get_user_model()

class UserProfileMiniSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='business_profile.company_name', read_only=True, default='')
    logo = serializers.ImageField(source='business_profile.logo', read_only=True, default=None)
    category = serializers.CharField(source='creator_profile.category', read_only=True, default='')
    avatar = serializers.ImageField(source='creator_profile.avatar', read_only=True, default=None)

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'role', 'company_name', 'logo', 'category', 'avatar']

class MeetingSerializer(serializers.ModelSerializer):
    host_details = UserProfileMiniSerializer(source='host', read_only=True)
    guest_details = UserProfileMiniSerializer(source='guest', read_only=True)

    class Meta:
        model = Meeting
        fields = [
            'id', 'title', 'room_name', 'host', 'guest', 
            'host_details', 'guest_details', 'is_active', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['host', 'room_name', 'is_active']

    def validate(self, attrs):
        guest_user = attrs.get('guest')
        if guest_user.role and guest_user.role.name.upper() != 'CREATOR':
            raise serializers.ValidationError({"guest": "Target guest must be a CREATOR."})
        return attrs
