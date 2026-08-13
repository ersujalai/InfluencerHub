from rest_framework import generics, filters, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from .models import CreatorProfile
from .serializers import CreatorProfileSerializer
from .filters import CreatorFilter

class CreatorPagination(PageNumberPagination):
    page_size = 8
    page_size_query_param = 'page_size'
    max_page_size = 1000

class CreatorProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CreatorProfileSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        profile, created = CreatorProfile.objects.get_or_create(user=self.request.user)
        return profile

class CreatorSearchView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CreatorProfileSerializer
    pagination_class = CreatorPagination
    
    # Enable filtering, search, and ordering backends
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = CreatorFilter
    
    # Configure text search fields
    search_fields = ['user__username', 'user__first_name', 'user__last_name', 'bio']
    
    # Configure sorting options
    ordering_fields = ['followers', 'pricing', 'user__username']
    ordering = ['id'] # Default sorting

    def get_queryset(self):
        return CreatorProfile.objects.select_related('user').all()

class CreatorProfileDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CreatorProfileSerializer
    queryset = CreatorProfile.objects.select_related('user').all()


class CreatorRefreshView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        creator_id = request.query_params.get('creator_id')

        if creator_id and user.is_staff:
            profile = generics.get_object_or_404(CreatorProfile, pk=creator_id)
        else:
            profile = generics.get_object_or_404(CreatorProfile, user=user)

        from .scraper import run_profile_scraper
        run_profile_scraper(profile)

        serializer = CreatorProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)
