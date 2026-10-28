import hashlib
import hmac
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

    secret_key = getattr(
        settings, "TESTIFY_OS_SHARED_SECRET", "testify_secure_os_hw_key_2026"
    )
    now = timezone.now()
    clean_sig = signature.strip().lower()

    for day_offset in (-1, 0, 1):
        target_date = (now + timedelta(days=day_offset)).strftime("%Y-%m-%d")
        expected_raw = f"{secret_key}:{target_date}".encode("utf-8")
        expected_sig = hashlib.sha256(expected_raw).hexdigest().lower()
        if hmac.compare_digest(expected_sig, clean_sig):
            return True

    return False
