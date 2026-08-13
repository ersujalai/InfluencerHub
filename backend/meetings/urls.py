from django.urls import path
from .views import MeetingListCreateView, MeetingDetailView, MeetingByRoomView, EndMeetingByRoomView

urlpatterns = [
    path('', MeetingListCreateView.as_view(), name='meeting_list_create'),
    path('<int:pk>/', MeetingDetailView.as_view(), name='meeting_detail'),
    path('room/<str:room_name>/', MeetingByRoomView.as_view(), name='meeting_by_room'),
    path('end-by-room/<str:room_name>/', EndMeetingByRoomView.as_view(), name='end_meeting_by_room'),
]
