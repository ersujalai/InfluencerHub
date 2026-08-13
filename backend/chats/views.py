from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth import get_user_model
from django.db.models import Q
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from notifications.utils import send_user_notification
from .models import ChatMessage
from .serializers import ChatMessageSerializer
from campaigns.models import CampaignRequest

User = get_user_model()

def format_user_contact(contact, request):
    role_name = contact.role.name.upper() if contact.role else ''
    avatar_url = None
    niche = None
    company_name = None
    
    if hasattr(contact, 'creator_profile'):
        niche = contact.creator_profile.category
        if contact.creator_profile.avatar:
            avatar_url = request.build_absolute_uri(contact.creator_profile.avatar.url)
    if hasattr(contact, 'business_profile'):
        company_name = contact.business_profile.company_name
        if contact.business_profile.logo and not avatar_url:
            avatar_url = request.build_absolute_uri(contact.business_profile.logo.url)

    return {
        "id": contact.id,
        "username": contact.username,
        "first_name": contact.first_name,
        "last_name": contact.last_name,
        "role": role_name,
        "avatar": avatar_url,
        "category": niche,
        "company_name": company_name
    }

class ChatMessageHistoryView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ChatMessageSerializer

    def get_queryset(self):
        user = self.request.user
        recipient_id = self.request.query_params.get('recipient')
        
        if not recipient_id:
            return ChatMessage.objects.none()
            
        # Return conversation history sorted chronologically
        return ChatMessage.objects.filter(
            (Q(sender=user) & Q(recipient_id=recipient_id)) |
            (Q(sender_id=recipient_id) & Q(recipient=user))
        ).order_by('created_at')

    def perform_create(self, serializer):
        msg_obj = serializer.save(sender=self.request.user)
        recipient = msg_obj.recipient
        
        # 1. Trigger notification
        preview = msg_obj.message[:60] + "..." if len(msg_obj.message) > 60 else msg_obj.message
        send_user_notification(
            user=recipient,
            notification_type='NEW_MESSAGE',
            title=f"New Message from {self.request.user.username}",
            message=preview,
            related_id=self.request.user.id
        )

        # 2. Try WebSockets broadcast if channel layer is configured
        try:
            channel_layer = get_channel_layer()
            if channel_layer:
                ids = sorted([self.request.user.id, recipient.id])
                room_group_name = f"group_chat_{ids[0]}_{ids[1]}"
                async_to_sync(channel_layer.group_send)(
                    room_group_name,
                    {
                        "type": "chat_message",
                        "id": msg_obj.id,
                        "message": msg_obj.message,
                        "sender_id": self.request.user.id,
                        "sender_username": self.request.user.username,
                        "recipient_id": recipient.id,
                        "created_at": msg_obj.created_at.isoformat()
                    }
                )
        except Exception as e:
            print("WS broadcast failed in REST view:", e)

class ChatContactsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        target_user_id = request.query_params.get('user_id')
        
        # 1. Gather all user IDs from message exchanges
        msg_senders = ChatMessage.objects.filter(recipient=user).values_list('sender_id', flat=True)
        msg_recipients = ChatMessage.objects.filter(sender=user).values_list('recipient_id', flat=True)
        
        # 2. Gather all user IDs from collaboration requests
        collab_businesses = CampaignRequest.objects.filter(creator=user).values_list('business_id', flat=True)
        collab_creators = CampaignRequest.objects.filter(business=user).values_list('creator_id', flat=True)
        
        # Combine all unique contact user IDs
        contact_ids = set(list(msg_senders) + list(msg_recipients) + list(collab_businesses) + list(collab_creators))
        if target_user_id:
            try:
                contact_ids.add(int(target_user_id))
            except ValueError:
                pass

        contact_ids.discard(user.id) # Remove self
        
        contacts = User.objects.filter(id__in=contact_ids).select_related('creator_profile', 'business_profile')
        
        contacts_data = [format_user_contact(contact, request) for contact in contacts]
        return Response(contacts_data, status=status.HTTP_200_OK)

class UserSearchForChatView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if not query:
            # Return top active creators & businesses if no query
            users = User.objects.exclude(id=request.user.id).select_related('creator_profile', 'business_profile')[:15]
        else:
            users = User.objects.exclude(id=request.user.id).filter(
                Q(username__icontains=query) |
                Q(first_name__icontains=query) |
                Q(last_name__icontains=query) |
                Q(creator_profile__category__icontains=query) |
                Q(creator_profile__bio__icontains=query) |
                Q(business_profile__company_name__icontains=query)
            ).select_related('creator_profile', 'business_profile').distinct()[:20]

        results = [format_user_contact(user, request) for user in users]
        return Response(results, status=status.HTTP_200_OK)
