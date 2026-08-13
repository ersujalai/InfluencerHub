from django.db import models
from django.conf import settings

class Meeting(models.Model):
    title = models.CharField(max_length=255)
    room_name = models.CharField(max_length=100, unique=True)
    host = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='hosted_meetings'
    )
    guest = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='guest_meetings'
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} ({self.room_name}) - Host: {self.host.username} / Guest: {self.guest.username}"
