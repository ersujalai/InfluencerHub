import os
import joblib
import logging
import numpy as np
from pathlib import Path

from creators.models import CreatorProfile
from campaigns.models import CampaignRequest
from ai_features.services import get_creator_recommendations
from .preprocess import extract_creator_features, extract_campaign_features
from .feature_engineering import build_pair_feature_vector, get_match_reasons

logger = logging.getLogger(__name__)

ARTIFACTS_DIR = Path(__file__).resolve().parent
MODEL_PATH = ARTIFACTS_DIR / "model.pkl"
ENCODER_PATH = ARTIFACTS_DIR / "encoder.pkl"

# Lazy-loaded in-memory cache for ML artifacts
_MODEL_CACHE = None
_SCALER_CACHE = None

def get_ml_model_and_scaler():
    """
    Lazy loads and caches model.pkl and encoder.pkl in memory.
    Returns (model, scaler) or (None, None) if files are missing or corrupt.
    """
    global _MODEL_CACHE, _SCALER_CACHE

    if _MODEL_CACHE is not None and _SCALER_CACHE is not None:
        return _MODEL_CACHE, _SCALER_CACHE

    if not MODEL_PATH.exists() or not ENCODER_PATH.exists():
        logger.warning("ML model or encoder artifact file missing at %s. Will fallback to rule-based recommender.", MODEL_PATH)
        return None, None

    try:
        model = joblib.load(MODEL_PATH)
        scaler = joblib.load(ENCODER_PATH)
        _MODEL_CACHE = model
        _SCALER_CACHE = scaler
        logger.info("Successfully loaded ML model and scaler artifacts into memory cache.")
        return _MODEL_CACHE, _SCALER_CACHE
    except Exception as e:
        logger.error("Failed to load ML model or scaler artifacts: %s. Falling back to rule-based recommender.", str(e))
        return None, None


def clear_model_cache():
    """Clears cache after retraining."""
    global _MODEL_CACHE, _SCALER_CACHE
    _MODEL_CACHE = None
    _SCALER_CACHE = None


from django.db.models import Avg, Count
from reviews.models import Review

def predict_creator_matches_for_campaign(campaign_request, limit=10):
    """
    Ranks all CreatorProfiles for a specific CampaignRequest using the trained ML model.
    Bulk computes creator performance stats once to maintain O(1) query complexity.
    Falls back gracefully to existing rule-based recommender if model fails or is missing.
    """
    model, scaler = get_ml_model_and_scaler()

    # Bulk compute creator performance stats in 2 queries instead of 2N per-creator queries
    avg_ratings_dict = {
        r['reviewee']: float(r['avg'])
        for r in Review.objects.values('reviewee').annotate(avg=Avg('rating'))
        if r['avg'] is not None
    }
    completed_counts_dict = {
        c['creator']: c['count']
        for c in CampaignRequest.objects.filter(status__in=['ACCEPTED', 'COMPLETED']).values('creator').annotate(count=Count('id'))
    }

    # Fallback to rule-based system if model artifact is unavailable
    if model is None or scaler is None:
        logger.info("Using rule-based fallback for campaign ID %s", getattr(campaign_request, 'id', 'transient'))
        rule_recs = get_creator_recommendations(campaign_request)
        results = []
        for r in rule_recs[:limit]:
            prof = r['profile']
            c_feats = extract_creator_features(prof, avg_ratings_dict=avg_ratings_dict, completed_counts_dict=completed_counts_dict)
            camp_feats = extract_campaign_features(campaign_request)
            vec = build_pair_feature_vector(c_feats, camp_feats)
            reasons = get_match_reasons(c_feats, camp_feats, vec)
            results.append({
                'profile': prof,
                'creator_id': prof.user_id,
                'match_score': float(min(100, max(0, r['score']))),
                'reasons': reasons if reasons else ["Rule-based category and budget match"],
                'is_ml_fallback': True
            })
        return results

    camp_feats = extract_campaign_features(campaign_request)
    creators = CreatorProfile.objects.select_related('user').all()

    if not creators.exists():
        return []

    feature_vectors = []
    creator_profiles_list = []
    creator_feats_list = []

    for prof in creators:
        c_feats = extract_creator_features(prof, avg_ratings_dict=avg_ratings_dict, completed_counts_dict=completed_counts_dict)
        vec = build_pair_feature_vector(c_feats, camp_feats)
        feature_vectors.append(vec)
        creator_profiles_list.append(prof)
        creator_feats_list.append(c_feats)

    X_mat = np.array(feature_vectors)
    X_scaled = scaler.transform(X_mat)

    # Predict positive class probabilities (probability of successful campaign collaboration)
    if hasattr(model, 'predict_proba'):
        prob_matrix = model.predict_proba(X_scaled)
        if prob_matrix.shape[1] > 1:
            probs = prob_matrix[:, 1]
        else:
            probs = prob_matrix[:, 0]
    else:
        probs = model.predict(X_scaled)

    ranked_results = []
    for idx, prof in enumerate(creator_profiles_list):
        prob_val = float(probs[idx])
        vec = feature_vectors[idx]
        c_feats = creator_feats_list[idx]

        # Calculate a realistic, multi-factor calibrated match score
        # 1. Base ML model contribution (up to 50 points)
        ml_contrib = prob_val * 50.0

        # 2. Category & Platform match (up to 30 points)
        cat_contrib = 20.0 if vec[0] > 0.5 else 0.0
        plat_contrib = 10.0 if vec[1] > 0.5 else 0.0

        # 3. Creator Profile Quality & Stats factor (up to 20 points)
        foll_count = c_feats.get('followers', 0)
        eng_rate = c_feats.get('engagement_rate', 0.0)
        
        foll_contrib = min(10.0, (foll_count / 10000.0) * 10.0)
        eng_contrib = min(10.0, (eng_rate / 3.0) * 10.0)

        # Composite match score
        raw_score = ml_contrib + cat_contrib + plat_contrib + foll_contrib + eng_contrib

        # If category does not match at all, heavily penalty score
        if vec[0] <= 0.5:
            raw_score = min(40.0, raw_score * 0.5)

        final_score = round(max(5.0, min(100.0, raw_score)), 1)

        reasons = get_match_reasons(c_feats, camp_feats, vec)

        ranked_results.append({
            'profile': prof,
            'creator_id': prof.user_id,
            'match_score': final_score,
            'reasons': reasons,
            'is_ml_fallback': False
        })

    # Sort descending by match_score
    ranked_results.sort(key=lambda x: x['match_score'], reverse=True)
    return ranked_results[:limit]


def predict_campaign_opportunities_for_creator(creator_user, limit=10):
    """
    Ranks open CampaignRequests for a logged-in creator.
    Computes compatibility %, missing requirements list, and 1-2 concrete profile improvement suggestions.
    """
    try:
        prof = CreatorProfile.objects.get(user=creator_user)
    except CreatorProfile.DoesNotExist:
        return []

    c_feats = extract_creator_features(prof)
    
    # SCOPE CHOICE EXPLANATION:
    # CampaignRequest.creator represents the specific target recipient user for an offer/invitation.
    # In campaigns/views.py and SendRequest.jsx, a CampaignRequest is addressed to one specific creator.
    # Therefore, we filter by creator=creator_user so creators only see campaign invitations specifically sent to them.
    open_campaigns = CampaignRequest.objects.filter(creator=creator_user).order_by('-created_at')

    if not open_campaigns.exists():
        return []

    model, scaler = get_ml_model_and_scaler()
    opportunities = []

    for camp in open_campaigns[:20]:
        camp_feats = extract_campaign_features(camp)
        vec = build_pair_feature_vector(c_feats, camp_feats)

        if model is not None and scaler is not None:
            X_scaled = scaler.transform([vec])
            prob_val = float(model.predict_proba(X_scaled)[0, 1])
            compat_score = round(prob_val * 100.0, 1)
        else:
            # Rule fallback score calculation
            score = 30.0
            if vec[0] > 0.5: score += 40.0
            if vec[3] > 0.5: score += 20.0
            if vec[5] > 0.5: score += 10.0
            compat_score = min(100.0, score)

        # Missing requirements list
        missing_requirements = []
        if vec[0] <= 0.5:
            missing_requirements.append(f"Campaign category is '{camp_feats['category'].capitalize()}' (your profile is '{c_feats['category'].capitalize()}')")
        if vec[3] <= 0.5:
            diff = c_feats['pricing'] - camp_feats['budget']
            missing_requirements.append(f"Offered budget (₹{camp_feats['budget']:,.0f}) is ₹{diff:,.0f} below your base rate (₹{c_feats['pricing']:,.0f})")
        if vec[5] <= 0.5 and camp_feats['min_followers_required'] > 0:
            diff_foll = camp_feats['min_followers_required'] - c_feats['followers']
            missing_requirements.append(f"Requires {camp_feats['min_followers_required']:,} followers (needs {diff_foll:,} more)")
        if vec[7] <= 0.5 and camp_feats['min_engagement_required'] > 0:
            missing_requirements.append(f"Requires minimum engagement rate of {camp_feats['min_engagement_required']}% (yours is {c_feats['engagement_rate']}%)")

        # Concrete profile improvement suggestions
        suggestions = []
        if c_feats['followers'] < 10000:
            suggestions.append("Grow your audience with consistent daily Reels/Shorts to reach the 10k follower milestone.")
        if c_feats['engagement_rate'] < 3.0:
            suggestions.append("Boost engagement by responding to audience comments within 1 hour of publishing.")
        if not c_feats['is_verified']:
            suggestions.append("Maintain high on-time campaign delivery to qualify for Verified Creator status.")
        if c_feats['pricing'] == 0:
            suggestions.append("Set your base rate in Profile Settings to unlock instant brand budget matching.")

        opportunities.append({
            'campaign_id': camp.id,
            'title': camp.title,
            'description': camp.description,
            'budget': float(camp.budget),
            'deadline': camp.deadline.strftime('%Y-%m-%d') if camp.deadline else None,
            'business_username': camp.business.username,
            'compatibility_percentage': compat_score,
            'missing_requirements': missing_requirements,
            'improvement_suggestions': suggestions[:2]
        })

    opportunities.sort(key=lambda x: x['compatibility_percentage'], reverse=True)
    return opportunities[:limit]
