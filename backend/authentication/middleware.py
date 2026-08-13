"""
Custom middleware to disable caching for HTTP responses.
This prevents browsers (Chrome, Edge, Firefox, Safari) from serving cached protected pages
when a user clicks the browser Back button after logging out.
"""

class NoCacheMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        
        # Enforce strict Cache-Control headers on all HTTP responses
        response['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0, private'
        response['Pragma'] = 'no-cache'
        response['Expires'] = '0'
        
        return response
