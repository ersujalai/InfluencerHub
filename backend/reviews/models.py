from django.db import models
from django.conf import settings

class Review(models.Model):
    # Map to Contract by string to prevent circular dependency
    contract = models.ForeignKey(
        'campaigns.Contract',
        on_delete=models.CASCADE,
        related_name='reviews'
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reviews_written'
    )
    reviewee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reviews_received'
    )
    rating = models.IntegerField()
    communication_rating = models.IntegerField()
    quality_rating = models.IntegerField() # Represents communication or clarity/promptness
    review_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('contract', 'reviewer')

    def __str__(self):
        return f"Review by {self.reviewer.username} for {self.reviewee.username} on Contract #{self.contract.id}"
