from django.contrib import admin
from .models import Wallet, Escrow, Transaction, PlatformSettings, PlatformWallet, CommissionTransaction

@admin.register(PlatformWallet)
class PlatformWalletAdmin(admin.ModelAdmin):
    list_display = ['id', 'balance', 'updated_at', 'created_at']
    search_fields = ['id']
    ordering = ['-id']


@admin.register(CommissionTransaction)
class CommissionTransactionAdmin(admin.ModelAdmin):
    list_display = ['id', 'escrow', 'contract', 'amount', 'commission_rate', 'created_at']
    list_filter = ['created_at', 'commission_rate']
    search_fields = ['contract__title', 'escrow__id']
    ordering = ['-created_at']


@admin.register(Wallet)
class WalletAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'balance', 'updated_at']
    search_fields = ['user__username', 'user__email']


@admin.register(Escrow)
class EscrowAdmin(admin.ModelAdmin):
    list_display = ['id', 'contract', 'business', 'creator', 'amount', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['contract__title', 'business__username', 'creator__username']


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ['id', 'wallet', 'amount', 'transaction_type', 'description', 'created_at']
    list_filter = ['transaction_type', 'created_at']
    search_fields = ['wallet__user__username', 'description']


@admin.register(PlatformSettings)
class PlatformSettingsAdmin(admin.ModelAdmin):
    list_display = ['id', 'commission_rate', 'updated_at']
