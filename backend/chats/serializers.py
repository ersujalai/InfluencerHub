from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import ChatMessage

User = get_user_model()

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.IntegerField(source='sender.id', read_only=True)
    sender_username = serializers.CharField(source='sender.username', read_only=True)
    recipient_id = serializers.IntegerField(source='recipient.id', read_only=True)
    recipient_username = serializers.CharField(source='recipient.username', read_only=True)
    recipient = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())

    class Meta:
        model = ChatMessage
        fields = ['id', 'sender', 'sender_id', 'sender_username', 'recipient', 'recipient_id', 'recipient_username', 'message', 'created_at']
        read_only_fields = ['sender', 'sender_id', 'sender_username', 'recipient_id', 'recipient_username', 'created_at']
