from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth import get_user_model
from businesses.models import BusinessProfile
from creators.models import CreatorProfile

User = get_user_model()

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created and instance.role:
        role_name = instance.role.name.upper()
        if role_name == 'BUSINESS':
            BusinessProfile.objects.get_or_create(
                user=instance, 
                defaults={
                    'company_name': f"{instance.first_name} {instance.last_name}".strip() or instance.username,
                    'industry': 'Unassigned',
                }
            )
        elif role_name == 'CREATOR':
            CreatorProfile.objects.get_or_create(user=instance)
