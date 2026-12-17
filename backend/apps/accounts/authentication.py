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
                # SKIP fingerprint check for login and 2FA verification endpoints
                # because they need to handle the conflict themselves (to show the Force Logout button)
                path = request.path
                is_login_path = "/auth/student/login/" in path or "/auth/teacher/login/" in path or "/auth/2fa/login-verify/" in path
                
                if not is_login_path:
                    client_fingerprint = request.headers.get("X-Device-Fingerprint")
                    if user.device_fingerprint and user.device_fingerprint != client_fingerprint:
                        raise AuthenticationFailed("Account logged in on another device.")
            
            return user_auth

        return None
