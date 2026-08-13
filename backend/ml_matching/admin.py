from django.contrib import admin
from .models import CreatorMLFeatures, CampaignMLFeatures, MLPrediction, ModelTrainingLog

@admin.register(ModelTrainingLog)
class ModelTrainingLogAdmin(admin.ModelAdmin):
    list_display = ('id', 'model_version', 'trained_at', 'accuracy', 'precision', 'recall', 'f1', 'dataset_row_count')
    ordering = ('-trained_at',)

@admin.register(MLPrediction)
class MLPredictionAdmin(admin.ModelAdmin):
    list_display = ('id', 'creator', 'campaign', 'match_score', 'created_at')
    ordering = ('-created_at',)

admin.site.register(CreatorMLFeatures)
admin.site.register(CampaignMLFeatures)
