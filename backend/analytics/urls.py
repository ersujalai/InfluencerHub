from django.urls import path
from .views import AdminAnalyticsView, BusinessAnalyticsView, CreatorAnalyticsView
from .admin_views import (
    AdminUsersListView, AdminUserToggleActiveView, AdminUserDeleteView, AdminVerificationsListView,
    AdminVerificationToggleView, AdminEscrowsListView, AdminEscrowReleaseView,
    AdminEscrowRefundView, AdminSettingsView, AdminCategoriesView
)

urlpatterns = [
    path('admin/', AdminAnalyticsView.as_view(), name='admin_analytics'),
    path('business/', BusinessAnalyticsView.as_view(), name='business_analytics'),
    path('creator/', CreatorAnalyticsView.as_view(), name='creator_analytics'),
    
    # Admin Control Panel URLs
    path('admin/users/', AdminUsersListView.as_view(), name='admin_users_list'),
    path('admin/users/<int:user_id>/toggle-active/', AdminUserToggleActiveView.as_view(), name='admin_user_toggle_active'),
    path('admin/users/<int:user_id>/delete/', AdminUserDeleteView.as_view(), name='admin_user_delete'),
    path('admin/verifications/', AdminVerificationsListView.as_view(), name='admin_verifications_list'),
    path('admin/verifications/<int:profile_id>/toggle-verify/', AdminVerificationToggleView.as_view(), name='admin_verification_toggle'),
    path('admin/escrows/', AdminEscrowsListView.as_view(), name='admin_escrows_list'),
    path('admin/escrows/<int:escrow_id>/release/', AdminEscrowReleaseView.as_view(), name='admin_escrow_release'),
    path('admin/escrows/<int:escrow_id>/refund/', AdminEscrowRefundView.as_view(), name='admin_escrow_refund'),
    path('admin/settings/', AdminSettingsView.as_view(), name='admin_settings'),
    path('admin/categories/', AdminCategoriesView.as_view(), name='admin_categories'),
]
