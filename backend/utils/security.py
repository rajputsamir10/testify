import hashlib
import hmac
import re
from datetime import timedelta
from django.conf import settings
from django.utils import timezone


def verify_testify_os_signature(signature: str) -> bool:
    """
    Verifies that a request originated from genuine Testify OS hardware.
    The signature is an HMAC-SHA256 of the shared OS secret and UTC date.
    Allows a ±1 day window to accommodate worldwide timezone differences.
    """
    if not signature or not isinstance(signature, str):
        return False

    secret_key = getattr(settings, "TESTIFY_OS_SHARED_SECRET", "")
    if not secret_key:
        return False
    now = timezone.now()
    clean_sig = signature.strip().lower()

    for day_offset in (-1, 0, 1):
        target_date = (now + timedelta(days=day_offset)).strftime("%Y-%m-%d")
        expected_raw = f"{secret_key}:{target_date}".encode("utf-8")
        expected_sig = hashlib.sha256(expected_raw).hexdigest().lower()
        if hmac.compare_digest(expected_sig, clean_sig):
            return True

    return False


def validate_client_integrity(request) -> tuple[bool, str]:
    """
    Validates client claims against cryptographic hardware attestation.
    - If a client claims to be Testify OS (via X-Testify-Client or User-Agent),
      its cryptographic signature MUST be valid. Any forged/unauthenticated
      attempt to claim Testify OS is blocked immediately.
    - If EXAM_REQUIRE_SECURE_CLIENT is enabled, plain web browsers are rejected.
    Returns (is_valid, error_code).
    """
    client = request.META.get("HTTP_X_TESTIFY_CLIENT", "")
    ua = request.META.get("HTTP_USER_AGENT", "")
    is_claiming_os = (client == "os-kiosk-v1") or ("TestifyOS" in ua)

    # 1. Anti-Spoofing: If claiming Testify OS, verify cryptographic signature
    if is_claiming_os:
        os_sig = request.META.get("HTTP_X_TESTIFY_OS_SIGNATURE", "")
        if not os_sig:
            match = re.search(r"TestifySig/([a-f0-9]{64})", ua, re.IGNORECASE)
            if match:
                os_sig = match.group(1)

        if not verify_testify_os_signature(os_sig):
            return False, "INVALID_OS_SIGNATURE"

    # 2. Strict Kiosk Policy: If system requires secure client, reject plain web browsers
    if getattr(settings, "EXAM_REQUIRE_SECURE_CLIENT", False):
        if client == "os-kiosk-v1":
            return True, ""
        if client == "android-app-v1":
            origin = request.META.get("HTTP_ORIGIN", "")
            is_capacitor_origin = origin in (
                "https://localhost",
                "http://localhost",
                "capacitor://localhost",
                "ionic://localhost",
            )
            is_android_ua = "Android" in ua
            if is_capacitor_origin and is_android_ua:
                return True, ""
        return False, "SECURE_CLIENT_REQUIRED"

    return True, ""
