"""
========================================================================================
DESIGN CHOICE EXPLANATION:
----------------------------------------------------------------------------------------
In this platform, CampaignRequest objects link a Business to one specific targeted Creator.
To best fit the existing CreatorSearch.jsx and BusinessDashboard.jsx flows, we selected:

Choice (a): "Let a business fill out campaign requirements (or select an active campaign) 
BEFORE picking a creator and rank all creators against those requirements using ML."

Why this fits best:
1. Business leaders want to discover and compare creators tailored to specific campaign
   criteria (category, budget, target platform, follower minimums) BEFORE committing to send 
   an offer.
2. In addition to custom requirements matching, /ml/match/?campaign_id=... supports ranking
   creators for any existing CampaignRequest.
3. Creator profiles can also view ranked opportunities via /ml/campaigns-for-creator/.
========================================================================================
"""

import os
from django.http import FileResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework import status, generics
from django.shortcuts import get_object_or_404

from campaigns.models import CampaignRequest
from creators.models import CreatorProfile
from .models import ModelTrainingLog, MLPrediction
from .serializers import (
    ModelTrainingLogSerializer, 
    MLMatchResultSerializer, 
    CreatorCampaignOpportunitySerializer
)
from .ml.train_model import train_and_save_model, MODEL_PATH
from .ml.predict import (
    predict_creator_matches_for_campaign, 
    predict_campaign_opportunities_for_creator,
    clear_model_cache
)

class IsAdminUserRole(IsAuthenticated):
    """
    Custom permission check: IsAdminUser or user.role.name == 'ADMIN'.
    """
    def has_permission(self, request, view):
        is_auth = super().has_permission(request, view)
        if not is_auth:
            return False
        if request.user.is_staff or request.user.is_superuser:
            return True
        role_name = getattr(getattr(request.user, 'role', None), 'name', '').upper()
        return role_name == 'ADMIN'


class ModelTrainView(APIView):
    """
    POST /api/ml/train/ - Retrains the scikit-learn ML model on current DB data or optional uploaded CSV file.
    Admin only. Logs ModelTrainingLog row and saves model.pkl.
    """
    permission_classes = [IsAdminUserRole]

    def post(self, request):
        csv_file = request.FILES.get('file') or request.FILES.get('csv_file')
        try:
            metrics = train_and_save_model(csv_file=csv_file)
            clear_model_cache()
            return Response(metrics, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {"detail": f"Model training failed: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ModelTrainingLogsView(generics.ListAPIView):
    """
    GET /api/ml/train/logs/ - List past training runs for Admin UI.
    """
    permission_classes = [IsAdminUserRole]
    queryset = ModelTrainingLog.objects.all()
    serializer_class = ModelTrainingLogSerializer


class ModelDownloadView(APIView):
    """
    GET /api/ml/model/download/ - Admin download of trained model.pkl file.
    """
    permission_classes = [IsAdminUserRole]

    def get(self, request):
        if not MODEL_PATH.exists():
            return Response(
                {"detail": "model.pkl artifact file has not been generated yet. Please train the model first."}, 
                status=status.HTTP_404_NOT_FOUND
            )
        return FileResponse(
            open(MODEL_PATH, 'rb'), 
            as_attachment=True, 
            filename='model.pkl',
            content_type='application/octet-stream'
        )


import logging
logger = logging.getLogger(__name__)

class MatchCreatorsView(APIView):
    """
    GET /api/ml/match/?campaign_id=...
    Returns ranked creators with match_score (0-100), structured reasons list, top 10.
    Handles missing model, empty creator set, and missing/invalid campaign fields gracefully.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        campaign_id = request.query_params.get('campaign_id')
        campaign = None

        if campaign_id:
            try:
                campaign = CampaignRequest.objects.get(pk=campaign_id)
            except CampaignRequest.DoesNotExist:
                return Response({"detail": "CampaignRequest not found."}, status=status.HTTP_404_NOT_FOUND)
        else:
            # Fallback to latest campaign created by logged in business user
            campaign = CampaignRequest.objects.filter(business=request.user).order_by('-created_at').first()

        if not campaign:
            # If no existing campaign model is found, construct a lightweight transient feature dictionary
            category = request.query_params.get('category', 'lifestyle')
            budget = float(request.query_params.get('budget', 5000))
            platform = request.query_params.get('platform', 'instagram')
            min_followers = int(request.query_params.get('min_followers', 0))

            campaign = {
                'id': None,
                'category': category,
                'budget': budget,
                'platform': platform,
                'min_followers_required': min_followers,
                'min_engagement_required': 0.0,
                'target_audience_age_group': '18-24',
                'target_audience_gender': 'all',
                'target_country': 'india',
            }

        ranked_recs = predict_creator_matches_for_campaign(campaign, limit=10)

        # Log top prediction to MLPrediction table for audit trace
        for item in ranked_recs[:3]:
            try:
                MLPrediction.objects.create(
                    creator_id=item['creator_id'],
                    campaign=campaign if (isinstance(campaign, CampaignRequest) and campaign.id) else None,
                    match_score=item['match_score'],
                    reasons=item['reasons']
                )
            except Exception as e:
                logger.warning(f"Failed to log MLPrediction: {e}")

        serialized = MLMatchResultSerializer(ranked_recs, many=True).data
        return Response(serialized, status=status.HTTP_200_OK)


class CampaignsForCreatorView(APIView):
    """
    GET /api/ml/campaigns-for-creator/
    For Creator Dashboard: ranked open CampaignRequests/opportunities for logged-in creator,
    with compatibility %, missing requirements list, and concrete profile improvement suggestions.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        opportunities = predict_campaign_opportunities_for_creator(request.user, limit=10)
        serialized = CreatorCampaignOpportunitySerializer(opportunities, many=True).data
        return Response(serialized, status=status.HTTP_200_OK)
