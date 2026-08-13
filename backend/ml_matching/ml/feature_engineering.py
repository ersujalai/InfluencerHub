import math
import numpy as np

FEATURE_NAMES = [
    'category_match',
    'platform_match',
    'budget_coverage',
    'budget_fits',
    'follower_coverage',
    'followers_fit',
    'engagement_coverage',
    'engagement_fit',
    'location_match',
    'audience_age_match',
    'audience_gender_match',
    'creator_followers_log',
    'creator_engagement_rate',
    'creator_avg_rating',
    'creator_is_verified',
]

def build_pair_feature_vector(creator_feats, campaign_feats):
    """
    Constructs a 1D numpy array of pairwise feature vectors comparing a Creator and a Campaign.
    """
    cat_match = 1.0 if creator_feats['category'].strip().lower() == campaign_feats['category'].strip().lower() else 0.0
    
    plat_match = 1.0 if creator_feats['platform'].strip().lower() == campaign_feats['platform'].strip().lower() else 0.0

    creator_pricing = max(1.0, creator_feats['pricing'])
    camp_budget = campaign_feats['budget']
    budget_cov = min(3.0, camp_budget / creator_pricing) if creator_pricing > 0 else 1.0
    budget_fits = 1.0 if camp_budget >= creator_pricing else 0.0

    min_foll = campaign_feats['min_followers_required']
    creator_foll = creator_feats['followers']
    follower_cov = min(3.0, creator_foll / max(1.0, float(min_foll))) if min_foll > 0 else 1.0
    followers_fit = 1.0 if creator_foll >= min_foll else 0.0

    min_eng = campaign_feats['min_engagement_required']
    creator_eng = creator_feats['engagement_rate']
    eng_cov = min(3.0, creator_eng / max(0.1, float(min_eng))) if min_eng > 0 else 1.0
    eng_fit = 1.0 if creator_eng >= min_eng else 0.0

    loc_match = 0.0
    if creator_feats['location'] and campaign_feats.get('target_country'):
        if campaign_feats['target_country'].lower() in creator_feats['location'].lower() or creator_feats['location'].lower() in campaign_feats['target_country'].lower():
            loc_match = 1.0
    elif creator_feats['location']:
        loc_match = 0.5

    c_age = creator_feats['audience_age_group'].strip().lower()
    t_age = campaign_feats['target_audience_age_group'].strip().lower()
    age_match = 1.0 if c_age == t_age or t_age == 'all' or c_age == 'all' else 0.0

    c_gen = creator_feats['audience_gender'].strip().lower()
    t_gen = campaign_feats['target_audience_gender'].strip().lower()
    gen_match = 1.0 if c_gen == t_gen or t_gen == 'all' or c_gen == 'all' else 0.0

    followers_log = math.log1p(max(0, creator_feats['followers']))
    avg_rating = creator_feats['avg_rating']
    is_verified = float(creator_feats['is_verified'])

    vector = np.array([
        cat_match,
        plat_match,
        budget_cov,
        budget_fits,
        follower_cov,
        followers_fit,
        eng_cov,
        eng_fit,
        loc_match,
        age_match,
        gen_match,
        followers_log,
        creator_eng,
        avg_rating,
        is_verified,
    ], dtype=np.float64)

    return vector


def get_match_reasons(creator_feats, campaign_feats, vector):
    """
    Generates human-readable badges for positive matching criteria.
    """
    reasons = []

    cat_name = creator_feats.get('category', '').capitalize()
    if vector[0] > 0.5 and cat_name:
        reasons.append(f"✔ Category match ({cat_name})")
    
    plat_name = creator_feats.get('platform', '').capitalize()
    if vector[1] > 0.5 and plat_name:
        reasons.append(f"✔ Platform match ({plat_name})")

    if vector[3] > 0.5 and creator_feats.get('pricing', 0) > 0:
        reasons.append("✔ Offered budget covers base rate")

    min_foll = campaign_feats.get('min_followers_required', 0)
    creator_foll = creator_feats.get('followers', 0)
    if min_foll > 0 and vector[5] > 0.5:
        reasons.append("✔ Follower count meets requirement")
    elif creator_foll >= 10000:
        reasons.append(f"✔ Strong follower base ({creator_foll:,})")

    min_eng = campaign_feats.get('min_engagement_required', 0)
    creator_eng = creator_feats.get('engagement_rate', 0.0)
    if min_eng > 0 and vector[7] > 0.5:
        reasons.append("✔ High engagement rate meets requirement")
    elif creator_eng >= 3.0:
        reasons.append(f"✔ High engagement rate ({creator_eng}%)")

    if vector[8] > 0.5:
        reasons.append("✔ Target location match")

    c_age = creator_feats.get('audience_age_group', '').strip().lower()
    if vector[9] > 0.5 and c_age and c_age != 'all':
        reasons.append(f"✔ Target demographic age match ({c_age})")

    c_gen = creator_feats.get('audience_gender', '').strip().lower()
    if vector[10] > 0.5 and c_gen and c_gen != 'all':
        reasons.append(f"✔ Audience gender match ({c_gen.capitalize()})")

    if creator_feats.get('is_verified'):
        reasons.append("✔ Verified Creator badge")

    avg_rat = creator_feats.get('avg_rating', 0.0)
    if avg_rat >= 4.0:
        reasons.append(f"✔ Exceptional past rating ({avg_rat:.1f} ★)")

    return reasons
