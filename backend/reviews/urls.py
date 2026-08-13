from django.urls import path
from .views import ReviewListCreateView, ContractReviewsView

urlpatterns = [
    path('', ReviewListCreateView.as_view(), name='review_list_create'),
    path('contract/<int:contract_id>/', ContractReviewsView.as_view(), name='contract_reviews'),
]
