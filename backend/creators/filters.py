import django_filters
from .models import CreatorProfile

class CreatorFilter(django_filters.FilterSet):
    followers_min = django_filters.NumberFilter(field_name='followers', lookup_expr='gte')
    followers_max = django_filters.NumberFilter(field_name='followers', lookup_expr='lte')
    pricing_min = django_filters.NumberFilter(field_name='pricing', lookup_expr='gte')
    pricing_max = django_filters.NumberFilter(field_name='pricing', lookup_expr='lte')
    category = django_filters.CharFilter(field_name='category', lookup_expr='iexact')
    location = django_filters.CharFilter(field_name='location', lookup_expr='icontains')
    is_verified = django_filters.BooleanFilter(field_name='is_verified')
    
    # Custom filter for languages JSON field list
    language = django_filters.CharFilter(method='filter_language')
    
    # Custom filter for social platforms inside social_links JSON field dict
    platform = django_filters.CharFilter(method='filter_platform')

    class Meta:
        model = CreatorProfile
        fields = ['category', 'location', 'is_verified']

    def filter_language(self, queryset, name, value):
        if not value:
            return queryset
        # Search if the value exists inside the languages JSON list
        # E.g. {"languages": ["English", "Spanish"]}
        return queryset.filter(languages__contains=value)

    def filter_platform(self, queryset, name, value):
        if not value:
            return queryset
        platform_key = value.lower().strip()
        # Checks if key exists and has a non-empty string value
        return queryset.filter(social_links__has_key=platform_key).exclude(**{f"social_links__{platform_key}": ""})
