import json
from channels.generic.websocket import AsyncWebsocketConsumer

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")

        # Reject anonymous/unauthenticated socket requests
        if not self.user or self.user.is_anonymous:
            await self.close()
            return

        self.group_name = f"user_notifications_{self.user.id}"

        # Join user notification group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            # Leave user group
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        # We only push notifications from backend -> client,
        # but we can support marking as read or ping/pong here if needed.
        pass

    async def send_notification(self, event):
        # Called when a notification is broadcast to this group
        notification = event["notification"]
        await self.send(text_data=json.dumps(notification))
