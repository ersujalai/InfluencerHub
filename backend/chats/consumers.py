import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from .models import ChatMessage

User = get_user_model()

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        
        # Close connection if user is not authenticated
        if not self.user or self.user.is_anonymous:
            await self.close()
            return

        self.recipient_id = int(self.scope["url_route"]["kwargs"]["recipient_id"])
        
        # Disallow chatting with oneself
        if self.user.id == self.recipient_id:
            await self.close()
            return

        # Room name derived by sorting user IDs (ensures unique room per pair)
        ids = sorted([self.user.id, self.recipient_id])
        self.room_name = f"chat_{ids[0]}_{ids[1]}"
        self.room_group_name = f"group_{self.room_name}"

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "room_group_name"):
            # Leave room group
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        message_content = data.get("message", "").strip()
        if not message_content:
            return

        # Save message to database asynchronously
        msg_obj = await self.save_message(message_content)
        
        # Trigger notification to recipient asynchronously
        await self.trigger_message_notification(self.recipient_id, message_content)

        # Broadcast message to room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "chat_message",
                "id": msg_obj.id,
                "message": msg_obj.message,
                "sender_id": self.user.id,
                "sender_username": self.user.username,
                "recipient_id": self.recipient_id,
                "created_at": msg_obj.created_at.isoformat()
            }
        )

    async def chat_message(self, event):
        # Send message payload to WebSocket client
        await self.send(text_data=json.dumps({
            "id": event["id"],
            "message": event["message"],
            "sender_id": event["sender_id"],
            "sender_username": event["sender_username"],
            "recipient_id": event["recipient_id"],
            "created_at": event["created_at"]
        }))

    @database_sync_to_async
    def save_message(self, content):
        recipient = User.objects.get(id=self.recipient_id)
        return ChatMessage.objects.create(
            sender=self.user,
            recipient=recipient,
            message=content
        )

    @database_sync_to_async
    def trigger_message_notification(self, recipient_id, content):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        recipient = User.objects.get(id=recipient_id)
        from notifications.utils import send_user_notification
        preview = content[:60] + "..." if len(content) > 60 else content
        send_user_notification(
            user=recipient,
            notification_type='NEW_MESSAGE',
            title=f"New Message from {self.user.username}",
            message=preview,
            related_id=self.user.id
        )
