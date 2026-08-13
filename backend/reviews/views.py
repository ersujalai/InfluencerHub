from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import Review
from .serializers import ReviewSerializer
from campaigns.models import Contract

class ReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Review.objects.all()
        # Support filtering by user ID (reviewee)
        reviewee_id = self.request.query_params.get('reviewee', None)
        if reviewee_id is not None:
            queryset = queryset.filter(reviewee_id=reviewee_id)
        return queryset

    def create(self, request, *args, **kwargs):
        # Prevent duplicate reviews by same reviewer on same contract
        contract_id = request.data.get('contract')
        if Review.objects.filter(contract_id=contract_id, reviewer=request.user).exists():
            return Response(
                {"detail": "You have already submitted a review for this campaign contract."},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().create(request, *args, **kwargs)


class ContractReviewsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, contract_id):
        reviews = Review.objects.filter(contract_id=contract_id)
        # Filter: only show if user is either reviewer, reviewee, or contract participant
        contract = generics.get_object_or_404(Contract, pk=contract_id)
        is_biz = contract.campaign_request.business == request.user
        is_creator = contract.campaign_request.creator == request.user
        
        if not is_biz and not is_creator:
            return Response({"detail": "Access denied."}, status=status.HTTP_403_FORBIDDEN)
            
        serializer = ReviewSerializer(reviews, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
