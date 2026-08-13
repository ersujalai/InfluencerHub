from django.urls import path
from .views import ChatMessageHistoryView, ChatContactsView, UserSearchForChatView

urlpatterns = [
    path('messages/', ChatMessageHistoryView.as_view(), name='chat_history'),
    path('contacts/', ChatContactsView.as_view(), name='chat_contacts'),
    path('search/', UserSearchForChatView.as_view(), name='chat_search'),
]
