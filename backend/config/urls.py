from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('authentication.urls')),
    path('api/businesses/', include('businesses.urls')),
    path('api/creators/', include('creators.urls')),
    path('api/campaigns/', include('campaigns.urls')),
    path('api/chats/', include('chats.urls')),
    path('api/meetings/', include('meetings.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/reviews/', include('reviews.urls')),
    path('api/analytics/', include('analytics.urls')),
    path('api/ai/', include('ai_features.urls')),
    path('api/ml/', include('ml_matching.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
