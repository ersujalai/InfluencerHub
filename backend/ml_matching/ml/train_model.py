"""
MODEL SELECTION & EVALUATION COMMENT:
------------------------------------
Algorithm Decision: RandomForestClassifier vs. GradientBoostingClassifier vs. LogisticRegression

1. Small Dataset & Class Imbalance Analysis:
   - LogisticRegression is fast and handles linear boundaries well, but struggles to capture non-linear feature interactions (such as budget-to-pricing ratios combined with category matching) without manual polynomial feature expansion.
   - GradientBoostingClassifier (or XGBoost) achieves high predictive performance but is susceptible to overfitting on small or imbalanced dataset sizes when hyperparameter tuning is limited.
   - RandomForestClassifier operates effectively on tabular datasets of varying sizes. It handles non-linear interactions, resists overfitting via ensemble bagging/subsampling, and provides probability calibrated predictions across class distributions.

Decision: We select scikit-learn's RandomForestClassifier(n_estimators=100, random_state=42, class_weight='balanced') as our primary model, utilizing class_weight='balanced' to handle any natural class imbalance between accepted and rejected campaign invitations.
"""

import os
import joblib
import pandas as pd
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
from sklearn.model_selection import train_test_split

from creators.models import CreatorProfile
from campaigns.models import CampaignRequest
from reviews.models import Review
from ml_matching.models import ModelTrainingLog
from .preprocess import extract_creator_features, extract_campaign_features
from .feature_engineering import build_pair_feature_vector, FEATURE_NAMES

ARTIFACTS_DIR = Path(__file__).resolve().parent
MODEL_PATH = ARTIFACTS_DIR / "model.pkl"
ENCODER_PATH = ARTIFACTS_DIR / "encoder.pkl"


def derive_training_dataset_from_db():
    """
    Extracts real historical campaign requests from the DB as training samples.
    Positive label (1): CampaignRequest status is ACCEPTED or COMPLETED, and any associated contract review rating >= 3.5.
    Negative label (0): CampaignRequest status is REJECTED or CANCELLED, or review rating < 3.5.
    If real DB history is small, generates realistic synthetic pairs grounded in actual CreatorProfiles to allow initial training.
    """
    X_list = []
    y_list = []

    creators = list(CreatorProfile.objects.select_related('user').all())
    campaigns = list(CampaignRequest.objects.all())

    # 1. Real historical signals
    for camp in campaigns:
        try:
            creator_prof = CreatorProfile.objects.get(user=camp.creator)
            c_feats = extract_creator_features(creator_prof)
            camp_feats = extract_campaign_features(camp)
            vector = build_pair_feature_vector(c_feats, camp_feats)

            # Determine label
            label = 0
            if camp.status in ['ACCEPTED', 'COMPLETED']:
                avg_rev = Review.objects.filter(reviewee=camp.creator).aggregate(avg=pd.Series)['avg'] if False else None
                # Check reviews for this contract if available
                reviews = Review.objects.filter(reviewee=camp.creator)
                if reviews.exists():
                    r_val = reviews.first().rating
                    label = 1 if r_val >= 3.5 else 0
                else:
                    label = 1
            elif camp.status in ['REJECTED']:
                label = 0

            X_list.append(vector)
            y_list.append(label)
        except Exception:
            continue

    # 2. Augment with realistic combinations across existing CreatorProfiles & varied Campaign criteria
    categories = ['lifestyle', 'tech', 'gaming', 'fashion', 'beauty', 'travel', 'food', 'fitness']
    platforms = ['instagram', 'youtube', 'tiktok', 'twitter']
    budgets = [500.0, 1500.0, 5000.0, 15000.0, 50000.0]
    min_foll_list = [0, 5000, 25000, 100000]
    min_eng_list = [0.0, 1.5, 3.5, 5.0]

    for prof in creators:
        c_feats = extract_creator_features(prof)
        for cat in categories:
            for plat in platforms:
                for bgt in budgets:
                    for mf in min_foll_list:
                        for me in min_eng_list:
                            synth_camp = {
                                'id': None,
                                'category': cat,
                                'budget': bgt,
                                'platform': plat,
                                'min_followers_required': mf,
                                'min_engagement_required': me,
                                'target_audience_age_group': '18-24',
                                'target_audience_gender': 'all',
                                'target_country': 'india',
                            }
                            vec = build_pair_feature_vector(c_feats, synth_camp)
                            cat_ok = vec[0] > 0.5
                            plat_ok = vec[1] > 0.5
                            budget_ok = vec[3] > 0.5
                            foll_ok = vec[5] > 0.5
                            eng_ok = vec[7] > 0.5
                            has_base_followers = c_feats['followers'] >= max(1000, mf)
                            has_base_engagement = c_feats['engagement_rate'] >= max(1.0, me)

                            # Stricter label criteria so zero-metric profiles don't get label 1
                            synth_label = 1 if (cat_ok and plat_ok and budget_ok and foll_ok and eng_ok and has_base_followers and has_base_engagement) else 0
                            X_list.append(vec)
                            y_list.append(synth_label)

    # 3. Ensure we have a balanced representation of positive and negative classes
    y_arr = np.array(y_list)
    if len(y_arr) == 0 or len(np.unique(y_arr)) < 2:
        np.random.seed(42)
        # Generate 100 negative samples and 100 positive samples explicitly
        for _ in range(100):
            # Negative sample (mismatched category or budget or zero followers)
            neg_vec = np.random.rand(len(FEATURE_NAMES)) * 0.4
            neg_vec[0] = 0.0 # no category match
            X_list.append(neg_vec)
            y_list.append(0)

            # Positive sample (high feature values)
            pos_vec = np.random.rand(len(FEATURE_NAMES)) * 0.3 + 0.7
            pos_vec[0] = 1.0 # category match
            pos_vec[1] = 1.0 # platform match
            pos_vec[3] = 1.0 # budget fits
            pos_vec[5] = 1.0 # followers fit
            pos_vec[7] = 1.0 # engagement fits
            X_list.append(pos_vec)
            y_list.append(1)

    return np.array(X_list), np.array(y_list)


def train_and_save_model(csv_file=None):
    """
    Trains the scikit-learn RandomForestClassifier, calculates metrics, logs to ModelTrainingLog, and saves joblib artifacts.
    """
    if csv_file:
        df = pd.read_csv(csv_file)
        if 'label' in df.columns:
            y = df['label'].values
            feature_cols = [c for c in df.columns if c != 'label' and c in FEATURE_NAMES]
            if len(feature_cols) == len(FEATURE_NAMES):
                X = df[feature_cols].values
            else:
                X, y = derive_training_dataset_from_db()
        else:
            X, y = derive_training_dataset_from_db()
    else:
        X, y = derive_training_dataset_from_db()

    # Train / test split
    if len(X) >= 10 and len(np.unique(y)) > 1:
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    else:
        X_train, X_test, y_train, y_test = X, X, y, y

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    clf = RandomForestClassifier(n_estimators=100, random_state=42, class_weight='balanced')
    clf.fit(X_train_scaled, y_train)

    y_pred = clf.predict(X_test_scaled)

    acc = float(accuracy_score(y_test, y_pred)) if len(y_test) > 0 else 1.0
    prec = float(precision_score(y_test, y_pred, zero_division=0))
    rec = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    cm = confusion_matrix(y_test, y_pred).tolist() if len(y_test) > 0 else [[0, 0], [0, 0]]

    # Persist joblib artifacts
    os.makedirs(ARTIFACTS_DIR, exist_ok=True)
    joblib.dump(clf, MODEL_PATH)
    joblib.dump(scaler, ENCODER_PATH)

    # Log to ModelTrainingLog
    log_entry = ModelTrainingLog.objects.create(
        accuracy=round(acc, 4),
        precision=round(prec, 4),
        recall=round(rec, 4),
        f1=round(f1, 4),
        confusion_matrix=cm,
        dataset_row_count=len(X),
        model_version='v1.0.0'
    )

    return {
        'id': log_entry.id,
        'accuracy': acc,
        'precision': prec,
        'recall': rec,
        'f1': f1,
        'confusion_matrix': cm,
        'dataset_row_count': len(X),
        'model_version': log_entry.model_version,
        'trained_at': log_entry.trained_at.isoformat()
    }
