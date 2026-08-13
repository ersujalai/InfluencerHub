from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from .models import Notification
from .serializers import NotificationSerializer

def send_user_notification(user, notification_type, title, message, related_id=None):
    # 1. Save to Database
    notification = Notification.objects.create(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        related_id=related_id
    )

    # 2. Serialize Notification
    serializer = NotificationSerializer(notification)

    # 3. Broadcast live via Django Channels WebSocket Group
    channel_layer = get_channel_layer()
    if channel_layer:
        try:
            async_to_sync(channel_layer.group_send)(
                f"user_notifications_{user.id}",
                {
                    "type": "send_notification",
                    "notification": serializer.data
                }
            )
        except Exception as e:
            # Prevent failure in test environments where channel layer may be None/mocked
            print(f"Error broadcasting live notification: {e}")

    return notification
