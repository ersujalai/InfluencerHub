from django.contrib.auth.models import AbstractUser
from django.db import models

class Role(models.Model):
    ADMIN = 'ADMIN'
    BUSINESS = 'BUSINESS'
    CREATOR = 'CREATOR'
    
    ROLE_CHOICES = [
        (ADMIN, 'Admin'),
        (BUSINESS, 'Business'),
        (CREATOR, 'Creator'),
    ]
    
    name = models.CharField(max_length=20, choices=ROLE_CHOICES, unique=True)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.get_name_display()

class User(AbstractUser):
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name='users', null=True)
    phone_number = models.CharField(max_length=15, blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.role.name if self.role else 'No Role'})"
