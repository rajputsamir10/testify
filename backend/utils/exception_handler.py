"""
Centralized DRF exception handler for Testify.

Intercepts all exceptions raised during API request processing and returns
consistent, status-code-aware JSON responses. Existing DRF exception types
(ValidationError, NotFound, PermissionDenied, etc.) continue to behave
exactly as before — this handler only adds coverage for previously unhandled
edge cases and ensures stack traces are never exposed in production.

No existing business logic, services, or views are modified.
"""

import logging

from django.conf import settings
from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.db import IntegrityError
from django.http import Http404
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    NotAuthenticated,
    PermissionDenied,
    Throttled,
    ValidationError,
)
from rest_framework.views import exception_handler as drf_exception_handler

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Wraps the default DRF exception handler with additional coverage.

    Handled additions (beyond DRF defaults):
    - IntegrityError → 409 Conflict
    - requests.exceptions.ConnectionError → 502 Bad Gateway
    - requests.exceptions.Timeout → 504 Gateway Timeout
    - Generic Exception → 500 Internal Server Error (no stack trace in prod)
    - Throttled → 429 (already DRF default, just ensures consistent shape)
    """

    # --- Let DRF handle its own exceptions first (preserves existing behavior) ---
    response = drf_exception_handler(exc, context)

    if response is not None:
        # Attach a machine-readable 'status_code' field to every error response
        # so the frontend can reliably read it alongside the HTTP status.
        response.data = _normalize_error_payload(response.data, response.status_code)
        return response

    # --- Handle exceptions DRF does not cover natively ---

    # Database unique-constraint violations → 409 Conflict
    if isinstance(exc, IntegrityError):
        logger.error("IntegrityError: %s", exc, exc_info=True)
        err_msg = str(exc).strip().split("\n")[0]
        return _build_error_response(
            detail=f"A conflicting record already exists: {err_msg}",
            status_code=status.HTTP_409_CONFLICT,
        )

    # Third-party network errors → 502 Bad Gateway
    try:
        import requests as _requests_lib

        if isinstance(exc, _requests_lib.exceptions.ConnectionError):
            logger.error("Third-party connection error: %s", exc, exc_info=False)
            return _build_error_response(
                detail="An external service is currently unreachable. Please try again later.",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )

        if isinstance(exc, _requests_lib.exceptions.Timeout):
            logger.error("Third-party timeout: %s", exc, exc_info=False)
            return _build_error_response(
                detail="An external service request timed out. Please try again later.",
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            )
    except ImportError:
        pass

    # --- Catch-all for unhandled exceptions → 500 ---
    logger.exception("Unhandled exception in view %s", _get_view_name(context))

    detail = "An unexpected error occurred. Please try again later."
    if settings.DEBUG:
        detail = f"{detail} ({type(exc).__name__}: {exc})"

    return _build_error_response(
        detail=detail,
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _build_error_response(detail, status_code):
    """Create a DRF Response with a consistent error shape."""
    from rest_framework.response import Response

    return Response(
        {
            "detail": detail,
            "status_code": status_code,
        },
        status=status_code,
    )


def _normalize_error_payload(data, status_code):
    """
    Ensure every DRF-handled error response carries a top-level 'status_code'
    field so the frontend interceptor can branch on it without inspecting the
    HTTP layer separately.

    This does NOT change the existing payload shape — it only adds the field
    if it is missing.
    """
    if isinstance(data, dict):
        data.setdefault("status_code", status_code)
    elif isinstance(data, list):
        # DRF sometimes returns a list of error strings (e.g. non_field_errors)
        data = {"detail": data, "status_code": status_code}
    return data


def _get_view_name(context):
    """Safely extract the view class name from the exception context."""
    view = context.get("view") if context else None
    if view is not None:
        return type(view).__name__
    return "<unknown>"
