from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken


from rest_framework.exceptions import AuthenticationFailed

class CookieJWTAuthentication(JWTAuthentication):
    """Authenticate using Authorization header first, then HttpOnly access cookie."""

    def authenticate(self, request):
        header = self.get_header(request)
        user_auth = None
        
        if header is not None:
            user_auth = super().authenticate(request)
        else:
            raw_token = request.COOKIES.get(settings.AUTH_COOKIE_ACCESS_NAME)
            if raw_token:
                try:
                    validated_token = self.get_validated_token(raw_token)
                    user_auth = (self.get_user(validated_token), validated_token)
                except InvalidToken:
                    pass

        if user_auth:
            user, token = user_auth
            # Single-device enforcement for students and teachers
            if user.role in ["student", "teacher"]:
                client_fingerprint = request.headers.get("X-Device-Fingerprint")
                # If the account has a fingerprint and the client provides one, they must match
                # Or if the account has a fingerprint but the client doesn't provide one, it's suspicious
                if user.device_fingerprint and user.device_fingerprint != client_fingerprint:
                    raise AuthenticationFailed("Account logged in on another device.")
            
            return user_auth

        return None
