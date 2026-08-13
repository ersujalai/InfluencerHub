from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from .models import BusinessProfile
from .serializers import BusinessProfileSerializer

class BusinessProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = BusinessProfileSerializer
    # Support both JSON (API client) and Multipart (File Upload) requests
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        # Safety fallback for pre-existing accounts
        profile, created = BusinessProfile.objects.get_or_create(
            user=self.request.user,
            defaults={
                'company_name': f"{self.request.user.first_name} {self.request.user.last_name}".strip() or self.request.user.username,
                'industry': 'Unassigned',
            }
        )
        return profile
