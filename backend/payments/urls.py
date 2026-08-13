from django.urls import path
from .views import (
    WalletDetailView, DepositFundsView, WithdrawFundsView,
    LockEscrowView, ReleaseEscrowView
)

urlpatterns = [
    path('wallet/', WalletDetailView.as_view(), name='wallet_detail'),
    path('wallet/deposit/', DepositFundsView.as_view(), name='wallet_deposit'),
    path('wallet/withdraw/', WithdrawFundsView.as_view(), name='wallet_withdraw'),
    
    # Escrows
    path('escrows/<int:contract_id>/lock/', LockEscrowView.as_view(), name='escrow_lock'),
    path('escrows/<int:contract_id>/release/', ReleaseEscrowView.as_view(), name='escrow_release'),
]
