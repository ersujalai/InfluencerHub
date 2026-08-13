from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from django.db.models import Sum, Count, Avg
from django.contrib.auth import get_user_model
import datetime
from decimal import Decimal

from authentication.models import Role
from creators.models import CreatorProfile
from businesses.models import BusinessProfile
from campaigns.models import Contract, CampaignRequest
from payments.models import Escrow, Transaction
from reviews.models import Review

User = get_user_model()

def get_past_6_months():
    # Helper to generate the start/end dates and string labels for the last 6 months
    months = []
    today = datetime.date.today()
    for i in range(5, -1, -1):
        # Calculate year and month offset
        year = today.year
        month = today.month - i
        while month <= 0:
            month += 12
            year -= 1
        
        # Start and end date of that month
        start_date = datetime.date(year, month, 1)
        if month == 12:
            end_date = datetime.date(year + 1, 1, 1) - datetime.timedelta(days=1)
        else:
            end_date = datetime.date(year, month + 1, 1) - datetime.timedelta(days=1)
            
        months.append({
            'label': start_date.strftime('%b %Y'),
            'start': start_date,
            'end': end_date
        })
    return months


class AdminAnalyticsView(APIView):
    permission_classes = [IsAuthenticated] # We support staff check or general auth for ease of testing, but let's check roles

    def get(self, request):
        if not request.user.is_staff and (not request.user.role or request.user.role.name != 'ADMIN'):
            return Response({"detail": "Admin permission required."}, status=403)

        # Basic Stats
        total_creators = User.objects.filter(role__name='CREATOR').count()
        total_businesses = User.objects.filter(role__name='BUSINESS').count()
        total_contracts = Contract.objects.count()
        
        active_contracts = Contract.objects.filter(status__in=['DRAFT', 'SIGNED']).count()
        completed_contracts = Contract.objects.filter(status='COMPLETED').count()
        
        completion_rate = 0.0
        if total_contracts > 0:
            completion_rate = round((completed_contracts / total_contracts) * 100, 1)

        # Platform Volume & Fees (10% platform commission fee simulation)
        total_escrowed = Escrow.objects.aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        platform_revenue = total_escrowed * Decimal('0.10') # 10% fee

        # Monthly campaign trends (last 6 months)
        monthly_campaigns = []
        months = get_past_6_months()
        for m in months:
            cnt = Contract.objects.filter(created_at__date__range=(m['start'], m['end'])).count()
            vol = Escrow.objects.filter(created_at__date__range=(m['start'], m['end'])).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
            monthly_campaigns.append({
                'month': m['label'],
                'campaigns': cnt,
                'volume': float(vol)
            })

        # Top Creator Categories
        categories_query = CreatorProfile.objects.values('category').annotate(count=Count('id')).order_by('-count')[:5]
        categories_breakdown = [{'category': c['category'] or 'Other', 'count': c['count']} for c in categories_query]

        # Top Spender Businesses
        top_businesses = []
        biz_profiles = BusinessProfile.objects.all()
        for profile in biz_profiles:
            spent = Escrow.objects.filter(
                contract__campaign_request__business=profile.user,
                status='RELEASED'
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
            
            top_businesses.append({
                'company_name': profile.company_name,
                'total_spent': float(spent),
                'industry': profile.industry
            })
        top_businesses = sorted(top_businesses, key=lambda x: x['total_spent'], reverse=True)[:5]

        # Top Performing Creators
        top_creators = []
        creator_profiles = CreatorProfile.objects.all()
        for profile in creator_profiles:
            avg_rating = Review.objects.filter(reviewee=profile.user).aggregate(avg=Avg('rating'))['avg'] or 0.0
            earnings = Escrow.objects.filter(
                contract__campaign_request__creator=profile.user,
                status='RELEASED'
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

            top_creators.append({
                'username': profile.user.username,
                'category': profile.category,
                'followers': profile.followers,
                'rating': round(float(avg_rating), 1),
                'earnings': float(earnings)
            })
        top_creators = sorted(top_creators, key=lambda x: (x['rating'], x['followers']), reverse=True)[:5]

        return Response({
            'total_creators': total_creators,
            'total_businesses': total_businesses,
            'total_contracts': total_contracts,
            'active_contracts': active_contracts,
            'completed_contracts': completed_contracts,
            'completion_rate': completion_rate,
            'platform_volume': float(total_escrowed),
            'platform_revenue': float(platform_revenue),
            'monthly_campaigns': monthly_campaigns,
            'categories_breakdown': categories_breakdown,
            'top_businesses': top_businesses,
            'top_creators': top_creators
        })


class BusinessAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if not user.role or user.role.name != 'BUSINESS':
            return Response({"detail": "Business role required."}, status=403)

        # Budget Metrics
        total_spent = Escrow.objects.filter(
            contract__campaign_request__business=user,
            status='RELEASED'
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        total_escrowed = Escrow.objects.filter(
            contract__campaign_request__business=user,
            status='HELD'
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        active_campaigns = Contract.objects.filter(
            campaign_request__business=user,
            status__in=['DRAFT', 'SIGNED']
        ).count()

        completed_campaigns = Contract.objects.filter(
            campaign_request__business=user,
            status='COMPLETED'
        ).count()

        # Monthly spending (last 6 months)
        monthly_spending = []
        months = get_past_6_months()
        for m in months:
            spent = Escrow.objects.filter(
                contract__campaign_request__business=user,
                status='RELEASED',
                created_at__date__range=(m['start'], m['end'])
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
            
            monthly_spending.append({
                'month': m['label'],
                'amount': float(spent)
            })

        # Creator category hires count
        hired_categories = Contract.objects.filter(
            campaign_request__business=user
        ).values('campaign_request__creator__creator_profile__category').annotate(count=Count('id'))
        
        category_hires = [
            {
                'category': h['campaign_request__creator__creator_profile__category'] or 'Uncategorized',
                'count': h['count']
            } for h in hired_categories
        ]

        # Average rating given by business
        avg_rating_given = Review.objects.filter(reviewer=user).aggregate(avg=Avg('rating'))['avg'] or 0.0

        return Response({
            'total_spent': float(total_spent),
            'total_escrowed': float(total_escrowed),
            'active_campaigns': active_campaigns,
            'completed_campaigns': completed_campaigns,
            'monthly_spending': monthly_spending,
            'category_hires': category_hires,
            'average_rating_given': round(float(avg_rating_given), 1)
        })


class CreatorAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if not user.role or user.role.name != 'CREATOR':
            return Response({"detail": "Creator role required."}, status=403)

        # Earnings metrics
        total_earned = Escrow.objects.filter(
            contract__campaign_request__creator=user,
            status='RELEASED'
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        active_campaigns = Contract.objects.filter(
            campaign_request__creator=user,
            status__in=['DRAFT', 'SIGNED']
        ).count()

        completed_campaigns = Contract.objects.filter(
            campaign_request__creator=user,
            status='COMPLETED'
        ).count()

        # Monthly income (last 6 months)
        monthly_earnings = []
        months = get_past_6_months()
        for m in months:
            earned = Escrow.objects.filter(
                contract__campaign_request__creator=user,
                status='RELEASED',
                created_at__date__range=(m['start'], m['end'])
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
            
            monthly_earnings.append({
                'month': m['label'],
                'amount': float(earned)
            })

        # Average ratings received
        avg_rating = Review.objects.filter(reviewee=user).aggregate(avg=Avg('rating'))['avg'] or 0.0

        # Followers growth projection (linear based on current followers)
        profile = getattr(user, 'creator_profile', None)
        followers = profile.followers if profile else 0
        followers_history = []
        for i, m in enumerate(months):
            # Simulate a 5% compounding growth backward for historical data
            compounded = followers / (1.05 ** (5 - i))
            followers_history.append({
                'month': m['label'],
                'followers': int(compounded)
            })

        return Response({
            'total_earned': float(total_earned),
            'active_campaigns': active_campaigns,
            'completed_campaigns': completed_campaigns,
            'monthly_earnings': monthly_earnings,
            'rating_average': round(float(avg_rating), 1),
            'followers_history': followers_history
        })
