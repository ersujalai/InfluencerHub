from urllib.parse import parse_qs
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

User = get_user_model()

@database_sync_to_async
def get_user(user_id):
    try:
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        return AnonymousUser()

class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode("utf-8")
        query_params = parse_qs(query_string)
        
        token_list = query_params.get("token")
        
        if not token_list:
            scope["user"] = AnonymousUser()
            return await super().__call__(scope, receive, send)

        token = token_list[0]
        
        try:
            # Verify and decode token using SimpleJWT AccessToken natively
            access_token = AccessToken(token)
            user_id = access_token.get("user_id") or access_token.get("id")
            
            # Fetch user asynchronously from DB
            scope["user"] = await get_user(user_id)
        except (InvalidToken, TokenError, Exception) as e:
            print(f"WebSocket Auth Failed: {e}")
            scope["user"] = AnonymousUser()

        return await super().__call__(scope, receive, send)
