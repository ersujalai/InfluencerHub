from django.urls import path
from .views import CreatorProfileView, CreatorSearchView, CreatorProfileDetailView, CreatorRefreshView

urlpatterns = [
    path('profile/', CreatorProfileView.as_view(), name='creator_profile'),
    path('refresh/', CreatorRefreshView.as_view(), name='creator_refresh'),
    path('', CreatorSearchView.as_view(), name='creator_search'),
    path('<int:pk>/', CreatorProfileDetailView.as_view(), name='creator_detail'),
]
