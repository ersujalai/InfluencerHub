from django.db import models
from django.conf import settings

class CreatorProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='creator_profile')
    avatar = models.ImageField(upload_to='creator_avatars/', blank=True, null=True)
    bio = models.TextField(blank=True, null=True)
    category = models.CharField(max_length=100, blank=True, null=True)
    languages = models.JSONField(default=list, blank=True)
    pricing = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    portfolio = models.JSONField(default=list, blank=True)
    experience = models.TextField(blank=True, null=True)
    social_links = models.JSONField(default=dict, blank=True)
    followers = models.IntegerField(default=0)
    engagement_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    location = models.CharField(max_length=255, blank=True, null=True)
    is_verified = models.BooleanField(default=False)
    platform = models.CharField(max_length=50, blank=True, null=True, default='Instagram')
    audience_age_group = models.CharField(max_length=50, blank=True, null=True, default='18-24')
    audience_gender = models.CharField(max_length=20, blank=True, null=True, default='All')
    target_country = models.CharField(max_length=100, blank=True, null=True, default='India')

    def __str__(self):
        return f"{self.user.username}'s Creator Profile"


class CreatorPost(models.Model):
    profile = models.ForeignKey(CreatorProfile, on_delete=models.CASCADE, related_name='posts')
    content = models.TextField()
    image_url = models.CharField(max_length=500, blank=True, null=True)
    likes = models.IntegerField(default=0)
    comments = models.IntegerField(default=0)
    posted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Post by {self.profile.user.username} - Likes: {self.likes}"
