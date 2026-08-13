from rest_framework.throttling import AnonRateThrottle, UserRateThrottle

class SafeAnonRateThrottle(AnonRateThrottle):
    def get_ident(self, request):
        ident = super().get_ident(request)
        if not ident:
            ident = '127.0.0.1'
        print(f"SafeAnonRateThrottle ident: {ident}")
        return ident

    def allow_request(self, request, view):
        allowed = super().allow_request(request, view)
        print(f"SafeAnonRateThrottle allow_request for key {getattr(self, 'key', None)}: allowed={allowed}")
        return allowed

class SafeUserRateThrottle(UserRateThrottle):
    def get_ident(self, request):
        ident = super().get_ident(request)
        if not ident:
            ident = '127.0.0.1'
        return ident
