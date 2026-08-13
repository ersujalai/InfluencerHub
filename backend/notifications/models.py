from django.db import models
from django.conf import settings

class Notification(models.Model):
    TYPE_CHOICES = [
        ('NEW_OFFER', 'New Offer'),
        ('OFFER_RESPONSE', 'Offer Response'),
        ('MEETING', 'Meeting Alert'),
        ('CAMPAIGN_COMPLETE', 'Campaign Complete'),
        ('PAYMENT', 'Payment Alert'),
        ('NEW_MESSAGE', 'New Message'),
        ('PROFILE_APPROVED', 'Profile Approved'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications'
    )
    notification_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES
    )
    title = models.CharField(max_length=255)
    message = models.TextField()
    related_id = models.IntegerField(null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification for {self.user.username} - {self.title} (Read: {self.is_read})"
