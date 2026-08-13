from rest_framework import serializers
from .models import Review

class ReviewSerializer(serializers.ModelSerializer):
    reviewer_username = serializers.CharField(source='reviewer.username', read_only=True)
    reviewee_username = serializers.CharField(source='reviewee.username', read_only=True)

    class Meta:
        model = Review
        fields = [
            'id', 'contract', 'reviewer', 'reviewer_username', 
            'reviewee', 'reviewee_username',
            'rating', 'communication_rating', 'quality_rating', 
            'review_text', 'created_at'
        ]
        read_only_fields = ['reviewer', 'reviewee']

    def validate(self, attrs):
        contract = attrs.get('contract')
        reviewer = self.context['request'].user
        
        # Enforce that reviewer belongs to the contract
        is_biz = contract.campaign_request.business == reviewer
        is_creator = contract.campaign_request.creator == reviewer
        
        if not is_biz and not is_creator:
            raise serializers.ValidationError("You must be a participant in this campaign contract to leave a review.")
            
        # Determine reviewee
        if is_biz:
            attrs['reviewee'] = contract.campaign_request.creator
        else:
            attrs['reviewee'] = contract.campaign_request.business
            
        attrs['reviewer'] = reviewer
        return attrs
