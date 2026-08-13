# Machine Learning Creator-Campaign Recommendation System Documentation (`ml_matching`)

## Overview

The `ml_matching` Django application delivers a trained scikit-learn recommendation engine for matching business sponsorship campaigns with target creator profiles. It replaces/extends the basic rule-based recommender without breaking existing authentication, data models, or routing.

---

## 1. Algorithm Selection & Trade-Off Evaluation

### Why Random Forest (`RandomForestClassifier`)?

During initial architecture evaluation, three scikit-learn classification algorithms were considered:

| Algorithm | Pros | Cons | Decision |
|---|---|---|---|
| **Logistic Regression** | Fast training, simple linear baseline | Cannot natively learn non-linear interactions (e.g. budget-to-pricing ratios combined with category matching) without manual polynomial expansion. | Rejected for primary matching. |
| **Gradient Boosting (GBM/XGBoost)** | State-of-the-art predictive power on tabular data | Prone to overfitting on small or unbalanced platform datasets when hyperparameter tuning is uncalibrated. | Secondary option. |
| **Random Forest (`RandomForestClassifier`)** | **Robust ensemble model**, handles non-linear feature interactions, handles class imbalance via `class_weight='balanced'`, resists overfitting via bagging/subsampling. | Slightly higher memory footprint for stored pickle artifacts (`model.pkl`). | **Selected Default** |

```python
# Model initialization parameters in ml_matching/ml/train_model.py
clf = RandomForestClassifier(
    n_estimators=100,
    random_state=42,
    class_weight='balanced'
)
```

---

## 2. Feature Engineering & Vector Representation

Every candidate Creator and Campaign pairing is transformed into a 15-dimensional numerical feature vector:

| Index | Feature Key | Data Type | Description |
|---|---|---|---|
| 0 | `category_match` | Binary (0/1) | `1` if creator category matches campaign category |
| 1 | `platform_match` | Binary (0/1) | `1` if creator platform matches campaign target platform |
| 2 | `budget_coverage` | Float (0.0-3.0) | Ratio of campaign budget to creator base rate (`budget / pricing`) |
| 3 | `budget_fits` | Binary (0/1) | `1` if campaign budget >= creator base pricing |
| 4 | `follower_coverage` | Float (0.0-3.0) | Ratio of creator followers to campaign min requirements |
| 5 | `followers_fit` | Binary (0/1) | `1` if creator followers >= campaign requirement |
| 6 | `engagement_coverage` | Float (0.0-3.0) | Ratio of creator engagement rate to campaign min requirement |
| 7 | `engagement_fit` | Binary (0/1) | `1` if creator engagement rate >= campaign requirement |
| 8 | `location_match` | Float (0.0-1.0) | Location/country string overlap score |
| 9 | `audience_age_match` | Binary (0/1) | `1` if audience age demographic overlaps target |
| 10 | `audience_gender_match` | Binary (0/1) | `1` if audience gender demographic overlaps target |
| 11 | `creator_followers_log` | Float | `log1p(followers)` continuous scaling |
| 12 | `creator_engagement_rate` | Float | Raw percentage (e.g. `4.5`) |
| 13 | `creator_avg_rating` | Float (0.0-5.0) | Average review rating computed from `reviews.Review` |
| 14 | `creator_is_verified` | Binary (0/1) | `1` if creator profile is platform verified |

---

## 3. Label Derivation Strategy

Training labels ($y \in \{0, 1\}$) are derived directly from real platform signals in the database:
- **Positive Signal ($y=1$)**: A past `CampaignRequest` reached status `ACCEPTED` or `COMPLETED` AND had an associated positive contract rating ($\ge 3.5$) in `reviews.Review`.
- **Negative Signal ($y=0$)**: A past `CampaignRequest` was `REJECTED`, or had a low review rating ($< 3.5$).

When historical records are below 50 rows (e.g. fresh environment), the pipeline generates realistic combinations grounded in real `CreatorProfile` records to allow scikit-learn training without errors.

---

## 4. Database Schema Additions (`ml_matching`)

### `CreatorMLFeatures`
Denormalized cache of creator metrics (`avg_rating`, `completed_campaigns_count`, `platform`, `audience_age_group`, `audience_gender`, `location`).

### `CampaignMLFeatures`
Denormalized cache of campaign criteria (`derived_category`, `urgency_days`, `min_followers_required`, `min_engagement_required`, `platform`, `target_audience_age_group`, `target_audience_gender`).

### `MLPrediction`
Log of calculated match scores (0–100) and structured reason lists.

### `ModelTrainingLog`
Audit table recording timestamps, accuracy, precision, recall, F1 score, dataset row counts, confusion matrix (`[[TN, FP], [FN, TP]]`), and model versions.

---

## 5. API Reference

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/ml/train/` | Admin Only | Trigger model retraining on DB data or optional uploaded CSV file |
| `GET` | `/api/ml/train/logs/` | Admin Only | Fetch historical training runs and metric logs |
| `GET` | `/api/ml/model/download/` | Admin Only | Download binary `model.pkl` file |
| `GET` | `/api/ml/match/?campaign_id=...` | Authenticated | Fetch ranked creators with match scores (0-100) and reason badges |
| `GET` | `/api/ml/campaigns-for-creator/` | Authenticated | Fetch ranked open campaigns for creator dashboard with compatibility % and improvement suggestions |

---

## 6. Retraining & Production Deployment Guidelines

### Retraining Workflow
1. Navigate to **Admin Console -> Platform Configurations -> Machine Learning Model Management**.
2. Click **Retrain ML Model** (or attach a custom dataset CSV file).
3. The system will re-extract platform signals, execute `RandomForestClassifier.fit()`, update metrics in `ModelTrainingLog`, and atomically replace `model.pkl` and `encoder.pkl`.
4. In-memory cache is automatically cleared (`clear_model_cache()`).

### Binary Model Artifact Retention (`.gitignore`)
As serialized `.pkl` files can grow large over time, binary files under `ml_matching/ml/*.pkl` are excluded from git commits via `.gitignore`. Models are generated dynamically on deployment or on-demand via `/api/ml/train/`.
