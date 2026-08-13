from django.http import StreamingHttpResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status, generics

from campaigns.models import CampaignRequest
from creators.serializers import CreatorProfileSerializer
from .services import (
    generate_brief_ai, draft_message_ai, suggest_reply_ai, 
    get_creator_recommendations, get_analytics_suggestions_rules,
    chatbox_assistant_ai, generate_chat_stream
)

class CampaignBriefAssistantView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        title = request.data.get('title', '').strip()
        category = request.data.get('category', '').strip()
        audience = request.data.get('audience', '').strip()
        tone = request.data.get('tone', 'professional').strip()

        if not title:
            return Response({"detail": "title is required."}, status=status.HTTP_400_BAD_REQUEST)

        brief = generate_brief_ai(title, category, audience, tone)
        return Response({"brief": brief}, status=status.HTTP_200_OK)


class MessageAssistantView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        sender_name = request.data.get('sender_name', '').strip()
        recipient_name = request.data.get('recipient_name', '').strip()
        campaign_title = request.data.get('campaign_title', '').strip()
        tone = request.data.get('tone', 'professional').strip()

        if not sender_name or not recipient_name or not campaign_title:
            return Response({"detail": "sender_name, recipient_name, and campaign_title are required."}, status=status.HTTP_400_BAD_REQUEST)

        message = draft_message_ai(sender_name, recipient_name, campaign_title, tone)
        return Response({"message": message}, status=status.HTTP_200_OK)


class ReplyAssistantView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        incoming_message = request.data.get('incoming_message', '').strip()
        sender_role = request.data.get('sender_role', 'CREATOR').strip()
        tone = request.data.get('tone', 'professional').strip()

        if not incoming_message:
            return Response({"detail": "incoming_message is required."}, status=status.HTTP_400_BAD_REQUEST)

        reply = suggest_reply_ai(incoming_message, sender_role, tone)
        return Response({"reply": reply}, status=status.HTTP_200_OK)


class CreatorRecommendationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        campaign_id = request.query_params.get('campaign_id')
        if not campaign_id:
            user = request.user
            latest_camp = CampaignRequest.objects.filter(business=user).order_by('-created_at').first()
            if not latest_camp:
                return Response([], status=status.HTTP_200_OK)
            campaign = latest_camp
        else:
            campaign = generics.get_object_or_404(CampaignRequest, pk=campaign_id)

        recs = get_creator_recommendations(campaign)
        
        serialized = []
        for r in recs[:5]:
            profile_data = CreatorProfileSerializer(r['profile']).data
            profile_data['match_score'] = r['score']
            serialized.append(profile_data)

        return Response(serialized, status=status.HTTP_200_OK)


class AnalyticsSuggestionsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        insights = get_analytics_suggestions_rules(request.user)
        return Response(insights, status=status.HTTP_200_OK)


class AISupportChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        history = request.data.get('history', [])
        message = request.data.get('message', '').strip()
        stream_requested = request.data.get('stream', True)

        if not message:
            return Response({"detail": "message is required."}, status=status.HTTP_400_BAD_REQUEST)

        if stream_requested:
            # Stream response token-by-token directly to client
            generator = generate_chat_stream(history, message)
            response = StreamingHttpResponse(generator, content_type='text/plain; charset=utf-8')
            response['X-Accel-Buffering'] = 'no' # Disable Nginx buffering
            return response
        else:
            # Fallback JSON response
            response_text = chatbox_assistant_ai(history, message)
            return Response({"reply": response_text}, status=status.HTTP_200_OK)
