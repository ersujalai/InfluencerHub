from django.urls import path
from .views import (
    CampaignBriefAssistantView, MessageAssistantView, ReplyAssistantView, 
    CreatorRecommendationView, AnalyticsSuggestionsView, AISupportChatView
)

urlpatterns = [
    path('brief/', CampaignBriefAssistantView.as_view(), name='ai_brief'),
    path('message/', MessageAssistantView.as_view(), name='ai_message'),
    path('reply/', ReplyAssistantView.as_view(), name='ai_reply'),
    path('recommendations/', CreatorRecommendationView.as_view(), name='ai_recommendations'),
    path('suggestions/', AnalyticsSuggestionsView.as_view(), name='ai_suggestions'),
    path('chat/', AISupportChatView.as_view(), name='ai_chat'),
]
