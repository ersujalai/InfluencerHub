from django.db import models
from django.conf import settings

class CampaignRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('REJECTED', 'Rejected'),
        ('NEGOTIATING', 'Negotiating'),
    ]

    business = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='sent_campaign_requests'
    )
    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='received_campaign_requests'
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    budget = models.DecimalField(max_digits=12, decimal_places=2)
    deadline = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    
    # Additive ML matching criteria fields (optional/nullable to preserve existing data)
    category = models.CharField(max_length=100, blank=True, null=True)
    platform = models.CharField(max_length=50, blank=True, null=True)
    target_country = models.CharField(max_length=100, blank=True, null=True)
    target_audience_age_group = models.CharField(max_length=50, blank=True, null=True)
    target_audience_gender = models.CharField(max_length=20, blank=True, null=True)
    min_followers_required = models.IntegerField(default=0, blank=True, null=True)
    min_engagement_required = models.DecimalField(max_digits=5, decimal_places=2, default=0.00, blank=True, null=True)
    
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='last_modified_requests'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} ({self.status}) - Biz: {self.business.username} / Creator: {self.creator.username}"


class Contract(models.Model):
    STATUS_CHOICES = [
        ('DRAFT', 'Draft'),
        ('SIGNED', 'Signed'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    campaign_request = models.OneToOneField(
        CampaignRequest, 
        on_delete=models.CASCADE, 
        related_name='contract'
    )
    title = models.CharField(max_length=255)
    brief = models.TextField()
    budget = models.DecimalField(max_digits=12, decimal_places=2)
    deadline = models.DateField()
    
    # Signatures
    business_signature = models.CharField(max_length=255, blank=True, null=True)
    business_signed_at = models.DateTimeField(blank=True, null=True)
    
    creator_signature = models.CharField(max_length=255, blank=True, null=True)
    creator_signed_at = models.DateTimeField(blank=True, null=True)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Contract: {self.title} ({self.status})"


class CampaignMilestone(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('SUBMITTED', 'Submitted'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]

    contract = models.ForeignKey(
        Contract, 
        on_delete=models.CASCADE, 
        related_name='milestones'
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    
    # Deliverables & feedback logs
    deliverables = models.TextField(blank=True, null=True)
    feedback = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Milestone: {self.title} ({self.status}) for Contract {self.contract.id}"
