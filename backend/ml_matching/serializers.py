from rest_framework import serializers
from .models import ModelTrainingLog, MLPrediction
from creators.serializers import CreatorProfileSerializer

class ModelTrainingLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModelTrainingLog
        fields = '__all__'

class MLMatchResultSerializer(serializers.Serializer):
    creator = CreatorProfileSerializer(source='profile')
    match_score = serializers.FloatField()
    reasons = serializers.ListField(child=serializers.CharField())
    is_ml_fallback = serializers.BooleanField(default=False)

class CreatorCampaignOpportunitySerializer(serializers.Serializer):
    campaign_id = serializers.IntegerField()
    title = serializers.CharField()
    description = serializers.CharField()
    budget = serializers.FloatField()
    deadline = serializers.CharField(allow_null=True)
    business_username = serializers.CharField()
    compatibility_percentage = serializers.FloatField()
    missing_requirements = serializers.ListField(child=serializers.CharField())
    improvement_suggestions = serializers.ListField(child=serializers.CharField())
