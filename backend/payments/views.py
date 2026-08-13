from decimal import Decimal
from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, serializers
from rest_framework.permissions import IsAuthenticated
from .models import (
    Wallet, Escrow, Transaction, PlatformSettings,
    PlatformWallet, CommissionTransaction, get_or_create_platform_wallet
)
from .serializers import WalletSerializer, EscrowSerializer
from campaigns.models import Contract

class WalletDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Retrieve or auto-create wallet (ensures legacy seeded users get wallets)
        wallet, created = Wallet.objects.get_or_create(user=request.user)
        serializer = WalletSerializer(wallet)
        return Response(serializer.data, status=status.HTTP_200_OK)

class DepositFundsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        amount_str = request.data.get("amount", "0")
        
        try:
            amount = Decimal(amount_str)
        except (ValueError, TypeError):
            return Response({"amount": ["Invalid decimal amount value."]}, status=status.HTTP_400_BAD_REQUEST)

        if amount <= 0:
            return Response({"amount": ["Deposit amount must be positive."]}, status=status.HTTP_400_BAD_REQUEST)

        # Simulate credit card transaction charge with atomic concurrency lock
        with transaction.atomic():
            wallet_obj, _ = Wallet.objects.get_or_create(user=request.user)
            wallet = Wallet.objects.select_for_update().get(pk=wallet_obj.pk)
            wallet.balance = Decimal(str(wallet.balance)) + amount
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type='DEPOSIT',
                description="Simulated Credit Card Deposit (Stripe Checkout)"
            )

        serializer = WalletSerializer(wallet)
        return Response(serializer.data, status=status.HTTP_200_OK)

class WithdrawFundsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        amount_str = request.data.get("amount", "0")
        
        try:
            amount = Decimal(amount_str)
        except (ValueError, TypeError):
            return Response({"amount": ["Invalid decimal amount value."]}, status=status.HTTP_400_BAD_REQUEST)

        if amount <= 0:
            return Response({"amount": ["Withdrawal amount must be positive."]}, status=status.HTTP_400_BAD_REQUEST)

        # Simulate withdrawal payout with atomic concurrency lock
        with transaction.atomic():
            wallet_obj, _ = Wallet.objects.get_or_create(user=request.user)
            wallet = Wallet.objects.select_for_update().get(pk=wallet_obj.pk)
            current_balance = Decimal(str(wallet.balance))
            if current_balance < amount:
                return Response({"amount": ["Insufficient wallet balance."]}, status=status.HTTP_400_BAD_REQUEST)

            wallet.balance = current_balance - amount
            wallet.save()

            Transaction.objects.create(
                wallet=wallet,
                amount=amount,
                transaction_type='WITHDRAWAL',
                description="Simulated Withdrawal payout to PayPal/Bank"
            )

        serializer = WalletSerializer(wallet)
        return Response(serializer.data, status=status.HTTP_200_OK)


class LockEscrowView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, contract_id):
        contract = get_object_or_404(Contract, pk=contract_id)
        user = request.user

        # Security: Only contract business host can fund escrow
        if contract.campaign_request.business != user:
            return Response({"detail": "Only the hiring brand can fund this contract escrow."}, status=status.HTTP_403_FORBIDDEN)

        with transaction.atomic():
            if hasattr(contract, 'escrow'):
                return Response({"detail": "Budget for this campaign is already locked in escrow."}, status=status.HTTP_400_BAD_REQUEST)

            wallet_obj, _ = Wallet.objects.get_or_create(user=user)
            wallet = Wallet.objects.select_for_update().get(pk=wallet_obj.pk)
            budget = Decimal(str(contract.budget))
            current_balance = Decimal(str(wallet.balance))

            if current_balance < budget:
                return Response({"detail": f"Insufficient wallet balance. You need ₹{budget} but only have ₹{current_balance}."}, status=status.HTTP_400_BAD_REQUEST)

            # Deduct from business balance
            wallet.balance = current_balance - budget
            wallet.save()

            # Create Escrow record
            escrow = Escrow.objects.create(
                contract=contract,
                business=user,
                creator=contract.campaign_request.creator,
                amount=budget,
                status='HELD'
            )

            # Log outgoing transaction
            Transaction.objects.create(
                wallet=wallet,
                amount=budget,
                transaction_type='ESCROW_LOCK',
                description=f"Fund Locked in Escrow for contract #{contract.id}: '{contract.title}'"
            )

        return Response(EscrowSerializer(escrow).data, status=status.HTTP_201_CREATED)


class ReleaseEscrowView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, contract_id):
        contract = get_object_or_404(Contract, pk=contract_id)
        user = request.user

        # Security: Only contract business host can release escrow
        if contract.campaign_request.business != user:
            return Response({"detail": "Only the hiring brand can release contract escrow funds."}, status=status.HTTP_403_FORBIDDEN)

        with transaction.atomic():
            # Lock the escrow row first to prevent concurrent double releases
            try:
                escrow = Escrow.objects.select_for_update().get(contract=contract)
            except Escrow.DoesNotExist:
                return Response({"detail": "No active escrow funds held for this contract."}, status=status.HTTP_400_BAD_REQUEST)

            if escrow.status != 'HELD':
                return Response({"detail": "No active escrow funds held for this contract."}, status=status.HTTP_400_BAD_REQUEST)

            creator = contract.campaign_request.creator
            amount = Decimal(str(escrow.amount))

            # Fetch platform settings & calculate commission vs net payout
            settings_obj = PlatformSettings.objects.first()
            commission_pct = settings_obj.commission_rate if settings_obj else Decimal('10.00')
            commission_fee = (amount * (commission_pct / Decimal('100.00'))).quantize(Decimal('0.01'))
            net_payout = amount - commission_fee

            # Lock creator wallet and platform wallet for thread-safe balance updates
            creator_wallet_obj, _ = Wallet.objects.get_or_create(user=creator)
            creator_wallet = Wallet.objects.select_for_update().get(pk=creator_wallet_obj.pk)

            platform_wallet_base = get_or_create_platform_wallet()
            platform_wallet = PlatformWallet.objects.select_for_update().get(pk=platform_wallet_base.pk)

            # 1. Credit creator wallet balance with net payout
            creator_wallet.balance = Decimal(str(creator_wallet.balance)) + net_payout
            creator_wallet.save()

            # 2. Credit PlatformWallet balance with commission fee
            platform_wallet.balance = Decimal(str(platform_wallet.balance)) + commission_fee
            platform_wallet.save()

            # 3. Create CommissionTransaction audit record
            CommissionTransaction.objects.create(
                escrow=escrow,
                contract=contract,
                amount=commission_fee,
                commission_rate=commission_pct
            )

            # 4. Update Escrow status
            escrow.status = 'RELEASED'
            escrow.save()

            # 5. Transition contract status to COMPLETED
            contract.status = 'COMPLETED'
            contract.save()

            # 6. Log transaction on Creator wallet
            Transaction.objects.create(
                wallet=creator_wallet,
                amount=net_payout,
                transaction_type='ESCROW_RELEASE',
                description=f"Released for contract #{contract.id} (Platform Commission of {commission_pct}% applied)"
            )

            # 7. Trigger notification
            from notifications.utils import send_user_notification
            send_user_notification(
                user=creator,
                notification_type='PAYMENT',
                title="Campaign Payout Released",
                message=f"Brand has released escrow payment of ₹{amount} for '{contract.title}'.",
                related_id=contract.id
            )

        return Response(EscrowSerializer(escrow).data, status=status.HTTP_200_OK)
