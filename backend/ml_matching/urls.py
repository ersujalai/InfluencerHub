from django.urls import path
from .views import (
    ModelTrainView,
    ModelTrainingLogsView,
    ModelDownloadView,
    MatchCreatorsView,
    CampaignsForCreatorView
)

urlpatterns = [
    path('train/', ModelTrainView.as_view(), name='ml_train'),
    path('train/logs/', ModelTrainingLogsView.as_view(), name='ml_train_logs'),
    path('model/download/', ModelDownloadView.as_view(), name='ml_model_download'),
    path('match/', MatchCreatorsView.as_view(), name='ml_match'),
    path('campaigns-for-creator/', CampaignsForCreatorView.as_view(), name='ml_campaigns_for_creator'),
]
