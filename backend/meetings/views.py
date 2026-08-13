import uuid
from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import Meeting
from .serializers import MeetingSerializer

class MeetingListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = MeetingSerializer

    def get_queryset(self):
        user = self.request.user
        # Return all active meetings involving the user
        return Meeting.objects.filter(
            Q(host=user) | Q(guest=user)
        ).order_by('-created_at')

    def perform_create(self, serializer):
        user = self.request.user
        role_name = user.role.name.upper() if user.role else ''
        
        if role_name != 'BUSINESS':
            raise serializers.ValidationError("Only BUSINESS users can schedule a video meeting.")

        # Generate a unique slug for WebRTC signaling
        unique_room = f"room_{uuid.uuid4().hex[:12]}"
        instance = serializer.save(
            host=user,
            room_name=unique_room,
            is_active=True
        )

        # Trigger meeting notification
        from notifications.utils import send_user_notification
        send_user_notification(
            user=instance.guest,
            notification_type='MEETING',
            title="Video Meeting Scheduled",
            message=f"Brand {user.username} has scheduled a WebRTC meeting: '{instance.title}'.",
            related_id=instance.id
        )

class MeetingDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = MeetingSerializer
    queryset = Meeting.objects.all()

    def get_queryset(self):
        user = self.request.user
        return Meeting.objects.filter(Q(host=user) | Q(guest=user))


from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

class MeetingByRoomView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, room_name):
        user = request.user
        try:
            meeting = Meeting.objects.get(room_name=room_name)
            if meeting.host == user or meeting.guest == user or user.is_staff:
                serializer = MeetingSerializer(meeting)
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        except Meeting.DoesNotExist:
            return Response({"detail": "Meeting not found."}, status=status.HTTP_404_NOT_FOUND)


class EndMeetingByRoomView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, room_name):
        user = request.user
        try:
            meeting = Meeting.objects.get(room_name=room_name)
            if meeting.host == user or meeting.guest == user or user.is_staff:
                meeting.is_active = False
                meeting.save()
                return Response({"detail": "Meeting ended successfully.", "is_active": False}, status=status.HTTP_200_OK)
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        except Meeting.DoesNotExist:
            return Response({"detail": "Meeting not found."}, status=status.HTTP_404_NOT_FOUND)
