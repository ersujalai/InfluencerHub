from django.db import models
from django.conf import settings

class CreatorMLFeatures(models.Model):
    """
    Cached and denormalized feature representations for a CreatorProfile.
    """
    creator_profile = models.OneToOneField(
        'creators.CreatorProfile', 
        on_delete=models.CASCADE, 
        related_name='ml_features'
    )
    category = models.CharField(max_length=100, blank=True, null=True)
    followers = models.IntegerField(default=0)
    engagement_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    pricing = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_verified = models.BooleanField(default=False)
    avg_rating = models.FloatField(default=0.0)
    completed_campaigns_count = models.IntegerField(default=0)
    platform = models.CharField(max_length=50, blank=True, null=True, default='Instagram')
    audience_age_group = models.CharField(max_length=50, blank=True, null=True, default='18-24')
    audience_gender = models.CharField(max_length=20, blank=True, null=True, default='All')
    location = models.CharField(max_length=255, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"ML Features: Creator Profile #{self.creator_profile_id}"


class CampaignMLFeatures(models.Model):
    """
    Cached and denormalized feature representations for a CampaignRequest.
    """
    campaign_request = models.OneToOneField(
        'campaigns.CampaignRequest', 
        on_delete=models.CASCADE, 
        related_name='ml_features'
    )
    derived_category = models.CharField(max_length=100, blank=True, null=True)
    budget = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    urgency_days = models.IntegerField(default=30)
    min_followers_required = models.IntegerField(default=0)
    min_engagement_required = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    platform = models.CharField(max_length=50, blank=True, null=True)
    target_audience_age_group = models.CharField(max_length=50, blank=True, null=True)
    target_audience_gender = models.CharField(max_length=20, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"ML Features: Campaign Request #{self.campaign_request_id}"


class MLPrediction(models.Model):
    """
    Logged predictions containing calculated match score and structured reasons.
    """
    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='ml_predictions'
    )
    campaign = models.ForeignKey(
        'campaigns.CampaignRequest', 
        on_delete=models.SET_NULL, 
        blank=True, 
        null=True,
        related_name='ml_predictions'
    )
    match_score = models.FloatField()  # 0.0 - 100.0
    reasons = models.JSONField(default=list)  # List of string badges e.g. ["✔ Category match", "✔ Budget fits"]
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Match score {self.match_score:.1f}%: Creator {self.creator_id} & Campaign {self.campaign_id}"


class ModelTrainingLog(models.Model):
    """
    Audit log of trained machine learning model runs.
    """
    trained_at = models.DateTimeField(auto_now_add=True)
    accuracy = models.FloatField()
    precision = models.FloatField()
    recall = models.FloatField()
    f1 = models.FloatField()
    confusion_matrix = models.JSONField(default=list)
    dataset_row_count = models.IntegerField(default=0)
    model_version = models.CharField(max_length=50, default='v1.0.0')

    class Meta:
        ordering = ['-trained_at']

    def __str__(self):
        return f"Model Training {self.model_version} at {self.trained_at.strftime('%Y-%m-%d %H:%M')} (F1: {self.f1:.3f})"
