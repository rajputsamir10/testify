"""Django settings for testify_backend project."""

from datetime import timedelta
from pathlib import Path

import environ

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Environment
env = environ.Env(
    DEBUG=(bool, False),
    DB_PORT=(int, 5432),
    EMAIL_PORT=(int, 587),
    EMAIL_TIMEOUT=(int, 10),
    EMAIL_USE_TLS=(bool, True),
    PLAYGROUND_DEFAULT_QUESTION_COUNT=(int, 5),
    PLAYGROUND_MAX_QUESTION_COUNT=(int, 10),
    PLAYGROUND_GENERATE_TIMEOUT_SECONDS=(int, 25),
)
django_env = env("DJANGO_ENV", default="development").strip().lower()
env_file_name = ".env.production" if django_env in {"production", "prod"} else ".env"

env_file = BASE_DIR / env_file_name
if not env_file.exists():
    env_file = BASE_DIR.parent / env_file_name

# Fallback to development env file if the selected env file is missing.
if not env_file.exists() and env_file_name != ".env":
    env_file = BASE_DIR / ".env"
if not env_file.exists() and env_file_name != ".env":
    env_file = BASE_DIR.parent / ".env"

environ.Env.read_env(env_file)

# Core settings
DEBUG = env.bool("DEBUG", default=False)
SECRET_KEY = env("SECRET_KEY", default=None)
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = "django-insecure-dev-only"
    else:
        raise RuntimeError("SECRET_KEY is required when DEBUG=False")

ALLOWED_HOSTS = env.list(
    "ALLOWED_HOSTS",
    default=["localhost", "127.0.0.1"] if DEBUG else [],
)
if not DEBUG and not ALLOWED_HOSTS:
    raise RuntimeError("ALLOWED_HOSTS must be set when DEBUG=False")
LOCAL_DEV_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
CSRF_TRUSTED_ORIGINS = env.list(
    "CSRF_TRUSTED_ORIGINS",
    default=LOCAL_DEV_ORIGINS,
)

# Application definition
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "cloudinary_storage",
    "django.contrib.staticfiles",
    "cloudinary",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "apps.organizations",
    "apps.accounts",
    "apps.god",
    "apps.departments",
    "apps.exams",
    "apps.questions",
    "apps.attempts",
    "apps.results",
    "apps.notifications",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.gzip.GZipMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "csp.middleware.CSPMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "utils.middleware.LicenseHeaderMiddleware",
]

ROOT_URLCONF = "testify_backend.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "testify_backend.wsgi.application"

# Database
database_url = env("DATABASE_URL", default=None)
if database_url:
    DATABASES = {"default": env.db("DATABASE_URL")}
    DATABASES["default"].setdefault("OPTIONS", {})
    DATABASES["default"]["OPTIONS"].setdefault(
        "sslmode", env("DB_SSLMODE", default="require")
    )
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": env("DB_NAME"),
            "USER": env("DB_USER"),
            "PASSWORD": env("DB_PASSWORD"),
            "HOST": env("DB_HOST"),
            "PORT": env("DB_PORT"),
            "OPTIONS": {
                "sslmode": env("DB_SSLMODE", default="require"),
            },
        }
    }

DATABASES["default"]["CONN_MAX_AGE"] = env.int("DB_CONN_MAX_AGE", default=60)

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = env("TIME_ZONE", default="Asia/Kolkata")
USE_I18N = True
USE_TZ = True

# Static and media
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

STATICFILES_DIRS = []
static_dir = BASE_DIR / "static"
if static_dir.exists():
    STATICFILES_DIRS.append(static_dir)
# Cloudinary Storage for Media Files
CLOUDINARY_STORAGE = {
    'CLOUD_NAME': env('CLOUDINARY_CLOUD_NAME', default=''),
    'API_KEY': env('CLOUDINARY_API_KEY', default=''),
    'API_SECRET': env('CLOUDINARY_API_SECRET', default='')
}

STORAGES = {
    "default": {
        "BACKEND": "cloudinary_storage.storage.MediaCloudinaryStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}

# Authentication
AUTH_USER_MODEL = "accounts.CustomUser"
AUTHENTICATION_BACKENDS = [
    "apps.accounts.backends.RoleAwareModelBackend",
]
# We intentionally support non-unique email USERNAME_FIELD with a custom backend.
SILENCED_SYSTEM_CHECKS = env.list("SILENCED_SYSTEM_CHECKS", default=["auth.W004"])
AUTH_COOKIE_ACCESS_NAME = env("AUTH_COOKIE_ACCESS_NAME", default="access_token")
AUTH_COOKIE_REFRESH_NAME = env("AUTH_COOKIE_REFRESH_NAME", default="refresh_token")
AUTH_COOKIE_SECURE = env.bool("AUTH_COOKIE_SECURE", default=not DEBUG)
AUTH_COOKIE_SAMESITE = env("AUTH_COOKIE_SAMESITE", default="Lax")
AUTH_COOKIE_DOMAIN = env("AUTH_COOKIE_DOMAIN", default="") or None

# OnlineCompiler.io code execution API
ONLINECOMPILER_API_URL = env("ONLINECOMPILER_API_URL", default="https://api.onlinecompiler.io")
ONLINECOMPILER_API_KEY = env("ONLINECOMPILER_API_KEY", default="")

# Gemini playground generation API
GEMINI_API_KEY = env("GEMINI_API_KEY", default="")
GEMINI_MODEL = env("GEMINI_MODEL", default="gemini-1.5-flash")

# GitHub Models API (for GPT-4o)
GITHUB_TOKEN = env("GITHUB_TOKEN", default="")
GITHUB_MODELS_URL = env("GITHUB_MODELS_URL", default="https://models.inference.ai.azure.com")
GITHUB_MODELS = env.list("GITHUB_MODELS", default=["gpt-4o", "gpt-4o-mini", "gpt-5", "grok-3", "meta-llama-3.1-70b-instruct"])

# Student playground safety limits
PLAYGROUND_DEFAULT_QUESTION_COUNT = env("PLAYGROUND_DEFAULT_QUESTION_COUNT", default=5)
PLAYGROUND_MAX_QUESTION_COUNT = env("PLAYGROUND_MAX_QUESTION_COUNT", default=20)
PLAYGROUND_GENERATE_TIMEOUT_SECONDS = env("PLAYGROUND_GENERATE_TIMEOUT_SECONDS", default=120)
PLAYGROUND_STUDENT_RATE_LIMIT = env("PLAYGROUND_STUDENT_RATE_LIMIT", default="3/m")
PLAYGROUND_IP_RATE_LIMIT = env("PLAYGROUND_IP_RATE_LIMIT", default="20/m")
GOD_MODE_AUTHORIZED_TESTERS = env.list("GOD_MODE_AUTHORIZED_TESTERS", default=[])
GOD_MODE_DEVELOPER_EMAILS = env.list("GOD_MODE_DEVELOPER_EMAILS", default=[])
GOD_ACCESS_KEY = env("GOD_ACCESS_KEY", default="")
GOD_ACCESS_COOKIE_NAME = "god_access_key"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "apps.accounts.authentication.CookieJWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": "120/min",
        "user": "600/min",
        "auth": "10/min",
        "otp": "6/min",
    },
    "URL_FORMAT_OVERRIDE": None,
    # Centralized exception handler — adds status_code field to every error
    # response and catches unhandled exceptions (IntegrityError, third-party
    # network failures, etc.) without altering existing DRF behaviour.
    "EXCEPTION_HANDLER": "utils.exception_handler.custom_exception_handler",
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# CORS
CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=LOCAL_DEV_ORIGINS,
)
CORS_ALLOW_CREDENTIALS = True
from corsheaders.defaults import default_headers
CORS_ALLOW_HEADERS = list(default_headers) + [
    "x-device-fingerprint",
    "x-testify-client",
    "x-testify-os-signature",
    "x-station-id",
    "x-station-timestamp",
    "x-station-signature",
    "x-os-digest",
]

# Client verification gatekeeper (enforce Testify OS / Testify Android App for exams)
EXAM_REQUIRE_SECURE_CLIENT = env.bool("EXAM_REQUIRE_SECURE_CLIENT", default=False)
TESTIFY_OS_SHARED_SECRET = env("TESTIFY_OS_SHARED_SECRET", default="")
TESTIFY_OS_DOWNLOAD_URL = env("TESTIFY_OS_DOWNLOAD_URL", default="")
APPROVED_OS_IMAGE_HASHES = env.list("APPROVED_OS_IMAGE_HASHES", default=[])

# Keep local web clients working in development even if .env origins are stale.
if DEBUG:
    for origin in LOCAL_DEV_ORIGINS:
        if origin not in CSRF_TRUSTED_ORIGINS:
            CSRF_TRUSTED_ORIGINS.append(origin)
        if origin not in CORS_ALLOWED_ORIGINS:
            CORS_ALLOWED_ORIGINS.append(origin)

# Email
EMAIL_BACKEND = "utils.email_backend.ResendEmailBackend"
EMAIL_HOST = env("EMAIL_HOST", default="smtp.resend.com")
EMAIL_PORT = env.int("EMAIL_PORT", default=587)
EMAIL_TIMEOUT = env.int("EMAIL_TIMEOUT", default=10)
EMAIL_USE_TLS = env.bool("EMAIL_USE_TLS", default=True)
EMAIL_HOST_USER = env("EMAIL_HOST_USER", default="resend")
EMAIL_HOST_PASSWORD = env("RESEND_API_KEY", default="")
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default="Testify <noreply@testify.software>")

# Security hardening
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = True
X_FRAME_OPTIONS = "DENY"
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=not DEBUG)
SESSION_COOKIE_SECURE = env.bool("SESSION_COOKIE_SECURE", default=not DEBUG)
CSRF_COOKIE_SECURE = env.bool("CSRF_COOKIE_SECURE", default=not DEBUG)
SESSION_COOKIE_SAMESITE = env("SESSION_COOKIE_SAMESITE", default="Lax" if DEBUG else "None")
CSRF_COOKIE_SAMESITE = env("CSRF_COOKIE_SAMESITE", default="Lax" if DEBUG else "None")
SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=31536000 if not DEBUG else 0)
SECURE_HSTS_INCLUDE_SUBDOMAINS = env.bool("SECURE_HSTS_INCLUDE_SUBDOMAINS", default=not DEBUG)
SECURE_HSTS_PRELOAD = env.bool("SECURE_HSTS_PRELOAD", default=not DEBUG)
USE_X_FORWARDED_HOST = env.bool("USE_X_FORWARDED_HOST", default=not DEBUG)

# Content Security Policy (django-csp 4.x)
CONTENT_SECURITY_POLICY = {
    "EXCLUDE_URL_PREFIXES": ["/admin"],
    "DIRECTIVES": {
        "default-src": ["'self'"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "res.cloudinary.com", "data:"],
        "font-src": ["'self'", "data:"],
        "connect-src": ["'self'"],
        "frame-ancestors": ["'none'"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
    },
}

if env.bool("SECURE_PROXY_SSL_HEADER_ENABLED", default=not DEBUG):
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# Rate limiting
RATELIMIT_USE_CACHE = "default"

# Logging for auth, OTP, submissions, and violations.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        },
    },
    "loggers": {
        "apps.accounts": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        "apps.god": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        "apps.attempts": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
        "apps.notifications": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Cashfree Settings
CASHFREE_APP_ID = env("CASHFREE_APP_ID", default="")
CASHFREE_SECRET_KEY = env("CASHFREE_SECRET_KEY", default="")
CASHFREE_IS_SANDBOX = env.bool("CASHFREE_IS_SANDBOX", default=True)
CASHFREE_WEBHOOK_SECRET = env("CASHFREE_WEBHOOK_SECRET", default="")

# URLs
FRONTEND_URL = env("FRONTEND_URL", default="http://localhost:3000")
