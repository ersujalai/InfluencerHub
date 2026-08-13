import datetime
from decimal import Decimal
from django.db.models import Avg
from creators.models import CreatorProfile
from campaigns.models import CampaignRequest
from reviews.models import Review

CATEGORIES_LIST = ['tech', 'gaming', 'fashion', 'lifestyle', 'beauty', 'travel', 'food', 'fitness', 'education']
PLATFORMS_LIST = ['instagram', 'youtube', 'tiktok', 'twitter']
AGE_GROUPS = ['13-17', '18-24', '25-34', '35-44', '45+']
GENDERS = ['all', 'male', 'female']

def derive_campaign_category(campaign_request):
    """
    Derive campaign category from explicit field or from title + description keywords.
    """
    if campaign_request.category:
        return campaign_request.category.lower().strip()

    text = f"{campaign_request.title} {campaign_request.description}".lower()
    for cat in CATEGORIES_LIST:
        if cat in text:
            return cat
    return 'lifestyle'

def extract_creator_features(creator_profile, avg_ratings_dict=None, completed_counts_dict=None):
    """
    Extracts raw numerical and categorical feature dictionary for a CreatorProfile.
    Uses precomputed bulk dictionaries if provided to achieve O(1) query performance per creator,
    otherwise falls back to single-record DB queries.
    """
    user_id = creator_profile.user_id

    if avg_ratings_dict is not None:
        avg_rating = avg_ratings_dict.get(user_id, 4.0)
    else:
        avg_rating = Review.objects.filter(reviewee=creator_profile.user).aggregate(avg=Avg('rating'))['avg']
        avg_rating = float(avg_rating) if avg_rating is not None else 4.0

    if completed_counts_dict is not None:
        completed_campaigns = completed_counts_dict.get(user_id, 0)
    else:
        completed_campaigns = CampaignRequest.objects.filter(
            creator=creator_profile.user,
            status__in=['ACCEPTED', 'COMPLETED']
        ).count()

    return {
        'creator_id': user_id,
        'category': (creator_profile.category or 'lifestyle').lower().strip(),
        'followers': int(creator_profile.followers or 0),
        'engagement_rate': float(creator_profile.engagement_rate or 0.0),
        'pricing': float(creator_profile.pricing or 0.0),
        'is_verified': 1 if creator_profile.is_verified else 0,
        'avg_rating': float(avg_rating),
        'completed_campaigns': completed_campaigns,
        'platform': getattr(creator_profile, 'platform', None) or 'instagram',
        'audience_age_group': getattr(creator_profile, 'audience_age_group', None) or '18-24',
        'audience_gender': getattr(creator_profile, 'audience_gender', None) or 'all',
        'location': (creator_profile.location or '').lower().strip(),
    }

def extract_campaign_features(campaign_request):
    """
    Extracts raw numerical and categorical feature dictionary for a CampaignRequest or transient campaign dict.
    """
    if isinstance(campaign_request, dict):
        category = (campaign_request.get('category') or 'lifestyle').lower().strip()
        budget = float(campaign_request.get('budget') or 0.0)
        platform = (campaign_request.get('platform') or 'instagram').lower().strip()
        min_followers = int(campaign_request.get('min_followers_required') or campaign_request.get('min_followers') or 0)
        min_engagement = float(campaign_request.get('min_engagement_required') or campaign_request.get('min_engagement') or 0.0)
        target_age = (campaign_request.get('target_audience_age_group') or '18-24').lower().strip()
        target_gender = (campaign_request.get('target_audience_gender') or 'all').lower().strip()
        target_country = (campaign_request.get('target_country') or 'india').lower().strip()
        return {
            'campaign_id': campaign_request.get('id', 0),
            'category': category,
            'budget': budget,
            'urgency_days': 30,
            'platform': platform,
            'min_followers_required': min_followers,
            'min_engagement_required': min_engagement,
            'target_audience_age_group': target_age,
            'target_audience_gender': target_gender,
            'target_country': target_country,
        }

    today = datetime.date.today()
    if getattr(campaign_request, 'deadline', None):
        days_left = max(1, (campaign_request.deadline - today).days)
    else:
        days_left = 30

    return {
        'campaign_id': getattr(campaign_request, 'id', 0),
        'category': derive_campaign_category(campaign_request),
        'budget': float(getattr(campaign_request, 'budget', 0.0) or 0.0),
        'urgency_days': days_left,
        'platform': (getattr(campaign_request, 'platform', None) or 'instagram').lower().strip(),
        'min_followers_required': int(getattr(campaign_request, 'min_followers_required', None) or 0),
        'min_engagement_required': float(getattr(campaign_request, 'min_engagement_required', None) or 0.0),
        'target_audience_age_group': (getattr(campaign_request, 'target_audience_age_group', None) or '18-24').lower().strip(),
        'target_audience_gender': (getattr(campaign_request, 'target_audience_gender', None) or 'all').lower().strip(),
        'target_country': (getattr(campaign_request, 'target_country', None) or 'india').lower().strip(),
    }
