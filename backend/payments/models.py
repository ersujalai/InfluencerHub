from django.db import models
from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

class Wallet(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='wallet'
    )
    balance = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        default=0.00
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Wallet: {self.user.username} - Balance: ₹{self.balance}"


class Escrow(models.Model):
    STATUS_CHOICES = [
        ('HELD', 'Held'),
        ('RELEASED', 'Released'),
        ('REFUNDED', 'Refunded'),
    ]

    # We map to campaigns.Contract by name string to prevent circular dependency imports!
    contract = models.OneToOneField(
        'campaigns.Contract', 
        on_delete=models.CASCADE, 
        related_name='escrow'
    )
    business = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='escrows_funded'
    )
    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='escrows_receivable'
    )
    amount = models.DecimalField(
        max_digits=12, 
        decimal_places=2
    )
    status = models.CharField(
        max_length=20, 
        choices=STATUS_CHOICES, 
        default='HELD'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Escrow #{self.id} - Amount: ₹{self.amount} ({self.status}) for Contract #{self.contract.id}"


class Transaction(models.Model):
    TYPE_CHOICES = [
        ('DEPOSIT', 'Deposit'),
        ('WITHDRAWAL', 'Withdrawal'),
        ('ESCROW_LOCK', 'Escrow Lock'),
        ('ESCROW_RELEASE', 'Escrow Release'),
        ('ESCROW_REFUND', 'Escrow Refund'),
    ]

    wallet = models.ForeignKey(
        Wallet,
        on_delete=models.CASCADE,
        related_name='transactions'
    )
    amount = models.DecimalField(
        max_digits=12, 
        decimal_places=2
    )
    transaction_type = models.CharField(
        max_length=20, 
        choices=TYPE_CHOICES
    )
    description = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Tx #{self.id} - {self.transaction_type}: ₹{self.amount} for {self.wallet.user.username}"


class PlatformSettings(models.Model):
    commission_rate = models.DecimalField(max_digits=5, decimal_places=2, default=10.00) # Default 10.00%
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Platform Settings - Commission: {self.commission_rate}%"


class PlatformWallet(models.Model):
    balance = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0.00
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Platform Wallet - Balance: ₹{self.balance}"


def get_or_create_platform_wallet():
    """Helper function to retrieve or initialize the singleton PlatformWallet."""
    wallet, _ = PlatformWallet.objects.get_or_create(id=1)
    return wallet


class CommissionTransaction(models.Model):
    escrow = models.ForeignKey(
        Escrow,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='commission_transactions'
    )
    contract = models.ForeignKey(
        'campaigns.Contract',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='commission_transactions'
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )
    commission_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Commission #{self.id} - Amount: ₹{self.amount} ({self.commission_rate}%)"


# Signal to automatically create a Wallet when a custom User is created
@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_user_wallet(sender, instance, created, **kwargs):
    if created:
        Wallet.objects.get_or_create(user=instance)
