import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Initialize Django ASGI application early to ensure AppRegistry is loaded before importing consumers/models
django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter
from chats.middleware import JWTAuthMiddleware
import chats.routing
import meetings.routing
import notifications.routing

# Merge WebSocket URL patterns from chats, meetings, and notifications apps
websocket_routes = (
    chats.routing.websocket_urlpatterns + 
    meetings.routing.websocket_urlpatterns + 
    notifications.routing.websocket_urlpatterns
)

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": JWTAuthMiddleware(
        URLRouter(
            websocket_routes
        )
    ),
})
