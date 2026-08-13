from datetime import timedelta, date
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.db.models import Q
from .models import CampaignRequest, Contract, CampaignMilestone
from .serializers import CampaignRequestSerializer, ContractSerializer, CampaignMilestoneSerializer
from notifications.utils import send_user_notification

class CampaignRequestListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CampaignRequestSerializer

    def get_queryset(self):
        user = self.request.user
        role_name = user.role.name.upper() if user.role else ''
        
        if role_name == 'BUSINESS':
            return CampaignRequest.objects.filter(business=user).order_by('-updated_at')
        elif role_name == 'CREATOR':
            return CampaignRequest.objects.filter(creator=user).order_by('-updated_at')
        
        return CampaignRequest.objects.all().order_by('-updated_at')

    def perform_create(self, serializer):
        user = self.request.user
        role_name = user.role.name.upper() if user.role else ''
        
        if role_name != 'BUSINESS':
            from rest_framework import serializers
            raise serializers.ValidationError("Only users with the BUSINESS role can initiate collaboration requests.")
            
        instance = serializer.save(
            business=user,
            sender=user,
            status='PENDING'
        )

        # Trigger new offer notification to Creator
        send_user_notification(
            user=instance.creator,
            notification_type='NEW_OFFER',
            title="New Collaboration Request",
            message=f"{user.username} invited you to join the campaign: '{instance.title}'",
            related_id=instance.id
        )

class CampaignRequestDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CampaignRequestSerializer
    queryset = CampaignRequest.objects.all()

    def get_queryset(self):
        user = self.request.user
        return CampaignRequest.objects.filter(Q(business=user) | Q(creator=user))

class AcceptRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        campaign_request = get_object_or_404(CampaignRequest, pk=pk)
        user = request.user
        
        if campaign_request.business != user and campaign_request.creator != user:
            return Response({"detail": "You do not have access to this request."}, status=status.HTTP_403_FORBIDDEN)
            
        if campaign_request.status in ['ACCEPTED', 'REJECTED']:
            return Response({"detail": "This request is already finalized."}, status=status.HTTP_400_BAD_REQUEST)
            
        if campaign_request.sender == user:
            return Response({"detail": "You cannot accept your own offer/terms. Waiting for other party response."}, status=status.HTTP_400_BAD_REQUEST)

        campaign_request.status = 'ACCEPTED'
        campaign_request.save()
        
        # 1. Auto-create Campaign Contract
        contract = Contract.objects.create(
            campaign_request=campaign_request,
            title=campaign_request.title,
            brief=campaign_request.description,
            budget=campaign_request.budget,
            deadline=campaign_request.deadline,
            status='DRAFT'
        )

        # 2. Seed Default Milestones
        deadline = campaign_request.deadline
        today = date.today()
        
        # Calculate draft due date (proportional fallback if deadline is too close)
        draft_days = 7
        review_days = 3
        if (deadline - today).days < 8:
            draft_days = max(1, int((deadline - today).days * 0.5))
            review_days = max(1, int((deadline - today).days * 0.8))

        milestones_to_create = [
            {
                "title": "Content Draft Submission",
                "description": "Creator submits the draft video review or creative copy for initial feedback.",
                "due_date": max(today, deadline - timedelta(days=draft_days))
            },
            {
                "title": "Final Review & Edits",
                "description": "Creator submits the final edited version incorporating feedback.",
                "due_date": max(today, deadline - timedelta(days=review_days))
            },
            {
                "title": "Publishing Confirmation",
                "description": "Creator publishes the approved post/video live and submits the post URL.",
                "due_date": deadline
            },
            {
                "title": "Payment Settlement",
                "description": "Verification of metrics and release of campaign funds.",
                "due_date": deadline
            }
        ]

        for m in milestones_to_create:
            CampaignMilestone.objects.create(
                contract=contract,
                title=m["title"],
                description=m["description"],
                due_date=m["due_date"],
                status='PENDING'
            )
        
        # Trigger offer accepted notification to opposite party
        other_party = campaign_request.business if user == campaign_request.creator else campaign_request.creator
        send_user_notification(
            user=other_party,
            notification_type='OFFER_RESPONSE',
            title="Offer Accepted",
            message=f"{user.username} accepted terms for campaign: '{campaign_request.title}'",
            related_id=contract.id
        )

        serializer = CampaignRequestSerializer(campaign_request)
        return Response(serializer.data, status=status.HTTP_200_OK)

class RejectRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        campaign_request = get_object_or_404(CampaignRequest, pk=pk)
        user = request.user
        
        if campaign_request.business != user and campaign_request.creator != user:
            return Response({"detail": "You do not have access to this request."}, status=status.HTTP_403_FORBIDDEN)
            
        if campaign_request.status in ['ACCEPTED', 'REJECTED']:
            return Response({"detail": "This request is already finalized."}, status=status.HTTP_400_BAD_REQUEST)
            
        campaign_request.status = 'REJECTED'
        campaign_request.save()

        # Trigger offer rejected notification
        other_party = campaign_request.business if user == campaign_request.creator else campaign_request.creator
        send_user_notification(
            user=other_party,
            notification_type='OFFER_RESPONSE',
            title="Offer Declined",
            message=f"{user.username} declined terms for campaign: '{campaign_request.title}'",
            related_id=campaign_request.id
        )
        
        serializer = CampaignRequestSerializer(campaign_request)
        return Response(serializer.data, status=status.HTTP_200_OK)

class NegotiateRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        campaign_request = get_object_or_404(CampaignRequest, pk=pk)
        user = request.user
        
        if campaign_request.business != user and campaign_request.creator != user:
            return Response({"detail": "You do not have access to this request."}, status=status.HTTP_403_FORBIDDEN)
            
        if campaign_request.status in ['ACCEPTED', 'REJECTED']:
            return Response({"detail": "This request is already finalized."}, status=status.HTTP_400_BAD_REQUEST)
            
        if campaign_request.sender == user:
            return Response({"detail": "You must wait for the other party's response before counter-negotiating again."}, status=status.HTTP_400_BAD_REQUEST)

        counter_budget = request.data.get('budget')
        counter_description = request.data.get('description')

        if not counter_budget or float(counter_budget) <= 0:
            return Response({"budget": ["Budget must be a positive number."]}, status=status.HTTP_400_BAD_REQUEST)
        if not counter_description:
            return Response({"description": ["Negotiation description is required."]}, status=status.HTTP_400_BAD_REQUEST)

        campaign_request.budget = counter_budget
        campaign_request.description = counter_description
        campaign_request.sender = user
        campaign_request.status = 'NEGOTIATING'
        campaign_request.save()

        # Trigger counter offer notification
        other_party = campaign_request.business if user == campaign_request.creator else campaign_request.creator
        send_user_notification(
            user=other_party,
            notification_type='NEW_OFFER',
            title="New Counter-Offer",
            message=f"{user.username} submitted counter terms for campaign: '{campaign_request.title}'",
            related_id=campaign_request.id
        )
        
        serializer = CampaignRequestSerializer(campaign_request)
        return Response(serializer.data, status=status.HTTP_200_OK)


# ---------------------------------------------------------------------
# Contracts & Milestones views
# ---------------------------------------------------------------------

class ContractDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ContractSerializer
    queryset = Contract.objects.all()

    def get_queryset(self):
        user = self.request.user
        return Contract.objects.filter(
            Q(campaign_request__business=user) | Q(campaign_request__creator=user)
        )

class SignContractView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        contract = get_object_or_404(Contract, pk=pk)
        user = request.user
        signature = request.data.get("signature", "").strip()

        if not signature:
            return Response({"signature": ["Signature is required."]}, status=status.HTTP_400_BAD_REQUEST)

        # Verify access
        is_biz = contract.campaign_request.business == user
        is_creator = contract.campaign_request.creator == user

        if not is_biz and not is_creator:
            return Response({"detail": "You do not have access to sign this contract."}, status=status.HTTP_403_FORBIDDEN)

        if contract.status in ['SIGNED', 'COMPLETED', 'CANCELLED']:
            return Response({"detail": "This contract cannot be signed in its current status."}, status=status.HTTP_400_BAD_REQUEST)

        # Set signatures
        if is_biz:
            contract.business_signature = signature
            contract.business_signed_at = timezone.now()
        elif is_creator:
            contract.creator_signature = signature
            contract.creator_signed_at = timezone.now()

        # Transition status to SIGNED if both signed
        both_signed = False
        if contract.business_signature and contract.creator_signature:
            contract.status = 'SIGNED'
            both_signed = True

        contract.save()

        # Trigger signature alert notifications
        other_party = contract.campaign_request.business if user == contract.campaign_request.creator else contract.campaign_request.creator
        if both_signed:
            send_user_notification(
                user=contract.campaign_request.business,
                notification_type='CAMPAIGN_COMPLETE',
                title="Contract Fully Signed",
                message=f"Contract for '{contract.title}' is fully signed by both parties. Ready for execution.",
                related_id=contract.id
            )
            send_user_notification(
                user=contract.campaign_request.creator,
                notification_type='CAMPAIGN_COMPLETE',
                title="Contract Fully Signed",
                message=f"Contract for '{contract.title}' is fully signed by both parties. Ready for execution.",
                related_id=contract.id
            )
        else:
            send_user_notification(
                user=other_party,
                notification_type='CAMPAIGN_COMPLETE',
                title="Contract Signed",
                message=f"{user.username} has signed the agreement for '{contract.title}'. Awaiting your signature.",
                related_id=contract.id
            )

        serializer = ContractSerializer(contract)
        return Response(serializer.data, status=status.HTTP_200_OK)

class SubmitMilestoneView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        milestone = get_object_or_404(CampaignMilestone, pk=pk)
        user = request.user
        deliverables = request.data.get("deliverables", "").strip()

        # Security: Only creator can submit deliverables
        if milestone.contract.campaign_request.creator != user:
            return Response({"detail": "Only the assigned creator can submit milestone deliverables."}, status=status.HTTP_403_FORBIDDEN)

        if not deliverables:
            return Response({"deliverables": ["Deliverables notes/links are required."]}, status=status.HTTP_400_BAD_REQUEST)

        if milestone.status == 'APPROVED':
            return Response({"detail": "This milestone is already approved."}, status=status.HTTP_400_BAD_REQUEST)

        milestone.deliverables = deliverables
        milestone.status = 'SUBMITTED'
        milestone.save()

        # Trigger notification to Business
        send_user_notification(
            user=milestone.contract.campaign_request.business,
            notification_type='CAMPAIGN_COMPLETE',
            title="Milestone Submission",
            message=f"Creator submitted deliverables for milestone '{milestone.title}' of campaign '{milestone.contract.title}'.",
            related_id=milestone.contract.id
        )

        serializer = CampaignMilestoneSerializer(milestone)
        return Response(serializer.data, status=status.HTTP_200_OK)

class ReviewMilestoneView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        milestone = get_object_or_404(CampaignMilestone, pk=pk)
        user = request.user
        action = request.data.get("action", "").upper()
        feedback = request.data.get("feedback", "").strip()

        # Security: Only business can review deliverables
        if milestone.contract.campaign_request.business != user:
            return Response({"detail": "Only the hiring brand can review milestone submissions."}, status=status.HTTP_403_FORBIDDEN)

        if action not in ['APPROVE', 'REJECT']:
            return Response({"action": ["Action must be either 'APPROVE' or 'REJECT'."]}, status=status.HTTP_400_BAD_REQUEST)

        if milestone.status != 'SUBMITTED':
            return Response({"detail": "This milestone has no active deliverables submission to review."}, status=status.HTTP_400_BAD_REQUEST)

        if action == 'APPROVE':
            milestone.status = 'APPROVED'
            milestone.feedback = feedback or "Approved"
            
            # Trigger notification to Creator
            send_user_notification(
                user=milestone.contract.campaign_request.creator,
                notification_type='CAMPAIGN_COMPLETE',
                title="Milestone Approved!",
                message=f"Brand approved your deliverables for milestone '{milestone.title}'.",
                related_id=milestone.contract.id
            )
        else:
            milestone.status = 'REJECTED'
            if not feedback:
                return Response({"feedback": ["Feedback explaining revision requirements is required on rejection."]}, status=status.HTTP_400_BAD_REQUEST)
            milestone.feedback = feedback

            # Trigger notification to Creator
            send_user_notification(
                user=milestone.contract.campaign_request.creator,
                notification_type='CAMPAIGN_COMPLETE',
                title="Revision Requested",
                message=f"Brand requested revisions for milestone '{milestone.title}'. Feedback: {feedback}",
                related_id=milestone.contract.id
            )

        milestone.save()

        # Transition overall contract status if all milestones are APPROVED
        contract = milestone.contract
        if not contract.milestones.exclude(status='APPROVED').exists():
            contract.status = 'COMPLETED'
            contract.save()

            # Trigger campaign complete notification
            send_user_notification(
                user=contract.campaign_request.business,
                notification_type='CAMPAIGN_COMPLETE',
                title="Campaign Completed!",
                message=f"All milestones for '{contract.title}' have been completed and approved.",
                related_id=contract.id
            )
            send_user_notification(
                user=contract.campaign_request.creator,
                notification_type='CAMPAIGN_COMPLETE',
                title="Campaign Completed!",
                message=f"All milestones for '{contract.title}' have been completed and approved.",
                related_id=contract.id
            )

        serializer = CampaignMilestoneSerializer(milestone)
        return Response(serializer.data, status=status.HTTP_200_OK)
