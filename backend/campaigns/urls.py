from django.urls import path
from .views import (
    CampaignRequestListCreateView, CampaignRequestDetailView,
    AcceptRequestView, RejectRequestView, NegotiateRequestView,
    ContractDetailView, SignContractView, SubmitMilestoneView, ReviewMilestoneView
)

urlpatterns = [
    path('requests/', CampaignRequestListCreateView.as_view(), name='request_list_create'),
    path('requests/<int:pk>/', CampaignRequestDetailView.as_view(), name='request_detail'),
    path('requests/<int:pk>/accept/', AcceptRequestView.as_view(), name='request_accept'),
    path('requests/<int:pk>/reject/', RejectRequestView.as_view(), name='request_reject'),
    path('requests/<int:pk>/negotiate/', NegotiateRequestView.as_view(), name='request_negotiate'),
    
    # Contracts & Milestones
    path('contracts/<int:pk>/', ContractDetailView.as_view(), name='contract_detail'),
    path('contracts/<int:pk>/sign/', SignContractView.as_view(), name='contract_sign'),
    path('milestones/<int:pk>/submit/', SubmitMilestoneView.as_view(), name='milestone_submit'),
    path('milestones/<int:pk>/review/', ReviewMilestoneView.as_view(), name='milestone_review'),
]
