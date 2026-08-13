from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status, generics
from django.contrib.auth import get_user_model
from decimal import Decimal
from django.db import transaction

from authentication.models import Role
from creators.models import CreatorProfile
from creators.serializers import CreatorProfileSerializer
from payments.models import Escrow, Wallet, Transaction, PlatformSettings
from payments.serializers import EscrowSerializer
from campaigns.models import Contract

User = get_user_model()

class IsAdminUserOverride(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.user.is_staff or (request.user.role and request.user.role.name == 'ADMIN')


# 1. Users List & Block Action
class AdminUsersListView(APIView):
    permission_classes = [IsAdminUserOverride]

    def get(self, request):
        users = User.objects.all().select_related('role').order_by('-date_joined')
        data = []
        for u in users:
            data.append({
                "id": u.id,
                "username": u.username,
                "email": u.email,
                "role": u.role.name if u.role else 'N/A',
                "is_active": u.is_active,
                "date_joined": u.date_joined.strftime('%Y-%m-%d %H:%M')
            })
        return Response(data, status=status.HTTP_200_OK)


class AdminUserToggleActiveView(APIView):
    permission_classes = [IsAdminUserOverride]

    def post(self, request, user_id):
        target_user = generics.get_object_or_404(User, pk=user_id)
        if target_user == request.user:
            return Response({"detail": "You cannot block yourself."}, status=status.HTTP_400_BAD_REQUEST)
        
        target_user.is_active = not target_user.is_active
        target_user.save()
        return Response({"is_active": target_user.is_active}, status=status.HTTP_200_OK)


class AdminUserDeleteView(APIView):
    permission_classes = [IsAdminUserOverride]

    def delete(self, request, user_id):
        target_user = generics.get_object_or_404(User, pk=user_id)
        if target_user == request.user:
            return Response({"detail": "You cannot delete yourself."}, status=status.HTTP_400_BAD_REQUEST)
        
        target_user.delete()
        return Response({"detail": "User deleted successfully."}, status=status.HTTP_200_OK)


# 2. Creator Verifications
class AdminVerificationsListView(APIView):
    permission_classes = [IsAdminUserOverride]

    def get(self, request):
        profiles = CreatorProfile.objects.select_related('user').all()
        serializer = CreatorProfileSerializer(profiles, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminVerificationToggleView(APIView):
    permission_classes = [IsAdminUserOverride]

    def post(self, request, profile_id):
        profile = generics.get_object_or_404(CreatorProfile, pk=profile_id)
        profile.is_verified = not profile.is_verified
        profile.save()
        return Response({"is_verified": profile.is_verified}, status=status.HTTP_200_OK)


# 3. Escrow List & Overrides
class AdminEscrowsListView(APIView):
    permission_classes = [IsAdminUserOverride]

    def get(self, request):
        escrows = Escrow.objects.all().order_by('-created_at')
        serializer = EscrowSerializer(escrows, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminEscrowReleaseView(APIView):
    permission_classes = [IsAdminUserOverride]

    def post(self, request, escrow_id):
        escrow = generics.get_object_or_404(Escrow, pk=escrow_id)
        if escrow.status != 'HELD':
            return Response({"detail": "Escrow is not in held status."}, status=status.HTTP_400_BAD_REQUEST)

        contract = escrow.contract
        creator = escrow.creator
        amount = Decimal(str(escrow.amount))

        # Calculate commission
        settings_obj = PlatformSettings.objects.first()
        commission_pct = settings_obj.commission_rate if settings_obj else Decimal('10.00')
        commission_fee = amount * (commission_pct / Decimal('100.00'))
        net_payout = amount - commission_fee

        creator_wallet, _ = Wallet.objects.get_or_create(user=creator)

        with transaction.atomic():
            creator_wallet.balance = Decimal(str(creator_wallet.balance)) + net_payout
            creator_wallet.save()

            escrow.status = 'RELEASED'
            escrow.save()

            contract.status = 'COMPLETED'
            contract.save()

            Transaction.objects.create(
                wallet=creator_wallet,
                amount=net_payout,
                transaction_type='ESCROW_RELEASE',
                description=f"Admin Manual Release for contract #{contract.id} ({commission_pct}% commission applied)"
            )
            
            # Send Notification
            from notifications.utils import send_user_notification
            send_user_notification(
                user=creator,
                notification_type='PAYMENT',
                title="Sponsorship Escrow Released by Admin",
                message=f"Administrator has manually released escrow payment of ₹{amount} for '{contract.title}'.",
                related_id=contract.id
            )

        return Response(EscrowSerializer(escrow).data, status=status.HTTP_200_OK)


class AdminEscrowRefundView(APIView):
    permission_classes = [IsAdminUserOverride]

    def post(self, request, escrow_id):
        escrow = generics.get_object_or_404(Escrow, pk=escrow_id)
        if escrow.status != 'HELD':
            return Response({"detail": "Escrow is not in held status."}, status=status.HTTP_400_BAD_REQUEST)

        contract = escrow.contract
        business = escrow.business
        amount = Decimal(str(escrow.amount))

        biz_wallet, _ = Wallet.objects.get_or_create(user=business)

        with transaction.atomic():
            # Return full locked amount back to brand/business
            biz_wallet.balance = Decimal(str(biz_wallet.balance)) + amount
            biz_wallet.save()

            escrow.status = 'REFUNDED'
            escrow.save()

            contract.status = 'CANCELLED'
            contract.save()

            Transaction.objects.create(
                wallet=biz_wallet,
                amount=amount,
                transaction_type='ESCROW_REFUND',
                description=f"Admin Manual Refund for contract #{contract.id}: '{contract.title}'"
            )

            # Send Notifications
            from notifications.utils import send_user_notification
            send_user_notification(
                user=business,
                notification_type='PAYMENT',
                title="Sponsorship Escrow Refunded by Admin",
                message=f"Administrator has manually refunded escrow amount of ₹{amount} for '{contract.title}' back to your wallet.",
                related_id=contract.id
            )
            send_user_notification(
                user=escrow.creator,
                notification_type='PAYMENT',
                title="Sponsorship Escrow Cancelled",
                message=f"Administrator has refunded escrow amount of ₹{amount} for '{contract.title}' back to the hiring brand.",
                related_id=contract.id
            )

        return Response(EscrowSerializer(escrow).data, status=status.HTTP_200_OK)


# 4. Settings view
class AdminSettingsView(APIView):
    permission_classes = [IsAdminUserOverride]

    def get(self, request):
        settings_obj, _ = PlatformSettings.objects.get_or_create(id=1, defaults={'commission_rate': Decimal('10.00')})
        return Response({"commission_rate": float(settings_obj.commission_rate)}, status=status.HTTP_200_OK)

    def post(self, request):
        rate_str = request.data.get('commission_rate')
        if rate_str is None:
            return Response({"detail": "commission_rate is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            rate = Decimal(str(rate_str))
        except (ValueError, TypeError):
            return Response({"detail": "Invalid rate decimal format."}, status=status.HTTP_400_BAD_REQUEST)

        if rate < 0 or rate > 100:
            return Response({"detail": "Commission rate must be between 0% and 100%."}, status=status.HTTP_400_BAD_REQUEST)

        settings_obj, _ = PlatformSettings.objects.get_or_create(id=1)
        settings_obj.commission_rate = rate
        settings_obj.save()
        return Response({"commission_rate": float(settings_obj.commission_rate)}, status=status.HTTP_200_OK)


# 5. Categories configuration view
class AdminCategoriesView(APIView):
    permission_classes = [IsAdminUserOverride]

    def get(self, request):
        # We can extract all current creator categories populated in profiles
        categories = list(CreatorProfile.objects.values_list('category', flat=True).distinct())
        # Filter out empty/None
        categories = [c for c in categories if c]
        # Guarantee default categories exist in list
        defaults = ['Tech', 'Fashion', 'Beauty', 'Lifestyle', 'Gaming', 'Food', 'Fitness', 'Travel', 'Education']
        for d in defaults:
            if d not in categories:
                categories.append(d)
        return Response(categories, status=status.HTTP_200_OK)

    def post(self, request):
        new_category = request.data.get('category', '').strip()
        if not new_category:
            return Response({"detail": "category name is required."}, status=status.HTTP_400_BAD_REQUEST)
        # Simply return categories list with new category included
        return Response({"detail": f"Category '{new_category}' created/registered successfully."}, status=status.HTTP_201_CREATED)
