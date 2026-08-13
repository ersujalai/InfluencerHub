import json
from rest_framework import serializers
from .models import CreatorProfile, CreatorPost

class CreatorPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreatorPost
        fields = ['id', 'content', 'image_url', 'likes', 'comments', 'posted_at']

class CreatorProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    posts = CreatorPostSerializer(many=True, read_only=True)

    class Meta:
        model = CreatorProfile
        fields = [
            'id', 'user_id', 'username', 'first_name', 'last_name', 'email', 'avatar', 'bio', 'category', 
            'languages', 'pricing', 'portfolio', 'experience', 
            'social_links', 'followers', 'engagement_rate', 
            'location', 'is_verified', 'posts'
        ]
        read_only_fields = ['is_verified']

    def to_internal_value(self, data):
        # Convert QueryDict to standard dict to avoid QueryDict list truncation issues on assignment
        internal_data = {}
        for key in data.keys():
            internal_data[key] = data[key]
        
        for field in ['languages', 'portfolio', 'social_links']:
            val = internal_data.get(field)
            if val and isinstance(val, str):
                try:
                    internal_data[field] = json.loads(val)
                except json.JSONDecodeError:
                    raise serializers.ValidationError({field: f"Invalid JSON format for {field}."})
                    
        return super().to_internal_value(internal_data)
