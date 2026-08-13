from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import CampaignRequest, Contract, CampaignMilestone

User = get_user_model()

class BusinessMiniSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='business_profile.company_name', read_only=True)
    logo = serializers.ImageField(source='business_profile.logo', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'company_name', 'logo']

class CreatorMiniSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source='creator_profile.category', read_only=True)
    avatar = serializers.ImageField(source='creator_profile.avatar', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'category', 'avatar']

class CampaignRequestSerializer(serializers.ModelSerializer):
    business_details = BusinessMiniSerializer(source='business', read_only=True)
    creator_details = CreatorMiniSerializer(source='creator', read_only=True)
    sender_username = serializers.CharField(source='sender.username', read_only=True)
    contract_id = serializers.IntegerField(source='contract.id', read_only=True, default=None)

    class Meta:
        model = CampaignRequest
        fields = [
            'id', 'business', 'creator', 'title', 'description', 
            'budget', 'deadline', 'status', 'sender', 'sender_username',
            'business_details', 'creator_details', 'contract_id', 'created_at', 'updated_at'
        ]
        read_only_fields = ['business', 'status', 'sender']

    def validate_budget(self, value):
        if value <= 0:
            raise serializers.ValidationError("Budget must be a positive value.")
        return value

    def validate(self, attrs):
        creator_user = attrs.get('creator')
        if creator_user.role and creator_user.role.name.upper() != 'CREATOR':
            raise serializers.ValidationError({"creator": "Target user must have the CREATOR role."})
        return attrs


class CampaignMilestoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = CampaignMilestone
        fields = ['id', 'contract', 'title', 'description', 'due_date', 'status', 'deliverables', 'feedback', 'created_at', 'updated_at']
        read_only_fields = ['contract', 'title', 'description', 'due_date']


class ContractSerializer(serializers.ModelSerializer):
    milestones = CampaignMilestoneSerializer(many=True, read_only=True)
    business_details = BusinessMiniSerializer(source='campaign_request.business', read_only=True)
    creator_details = CreatorMiniSerializer(source='campaign_request.creator', read_only=True)
    escrow_status = serializers.SerializerMethodField()

    class Meta:
        model = Contract
        fields = [
            'id', 'campaign_request', 'title', 'brief', 'budget', 'deadline',
            'business_signature', 'business_signed_at', 
            'creator_signature', 'creator_signed_at', 
            'status', 'milestones', 'business_details', 'creator_details', 
            'escrow_status', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'campaign_request', 'title', 'brief', 'budget', 'deadline', 
            'status', 'business_signed_at', 'creator_signed_at', 'escrow_status'
        ]

    def get_escrow_status(self, obj):
        if hasattr(obj, 'escrow'):
            return obj.escrow.status
        return None
