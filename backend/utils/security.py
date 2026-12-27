# Copyright (c) 2026 Sharkgrid. All rights reserved.
import hashlib
import hmac
import re
import time
from datetime import timedelta

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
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


def verify_station_ed25519_signature(request) -> tuple[bool, str]:
    """
    Verifies per-machine Ed25519 station attestation (Option C Hybrid:
    pre-enrolled lab PCs and invigilator-approved ephemeral BYOD sessions).
    """
    station_id = request.META.get("HTTP_X_STATION_ID", "").strip()
    timestamp_str = request.META.get("HTTP_X_STATION_TIMESTAMP", "").strip()
    signature_hex = request.META.get("HTTP_X_STATION_SIGNATURE", "").strip()

    if not station_id or not timestamp_str or not signature_hex:
        return False, ""

    try:
        ts = int(timestamp_str)
    except ValueError:
        return False, "INVALID_OS_SIGNATURE"

    # Prevent replay attacks (±120 seconds clock skew window)
    if abs(int(time.time()) - ts) > 120:
        return False, "INVALID_OS_SIGNATURE"

    from apps.organizations.models import StationDevice

    device = StationDevice.objects.filter(id=station_id, status="approved").first()
    if not device:
        return False, "INVALID_OS_SIGNATURE"

    now = timezone.now()
    if device.expires_at and device.expires_at <= now:
        return False, "INVALID_OS_SIGNATURE"

    os_digest = request.META.get("HTTP_X_OS_DIGEST", "").strip().lower()
    approved_hashes = [
        h.strip().lower()
        for h in getattr(settings, "APPROVED_OS_IMAGE_HASHES", [])
        if str(h).strip()
    ]
    if approved_hashes:
        effective_digest = os_digest or (device.os_digest or "").lower()
        if not effective_digest or effective_digest not in approved_hashes:
            return False, "OS_TAMPERED"
    elif device.os_digest and os_digest and os_digest != device.os_digest.lower():
        return False, "OS_TAMPERED"

    user = getattr(request, "user", None)
    if user and getattr(user, "is_authenticated", False) and getattr(user, "role", None) != "god":
        if getattr(user, "organization_id", None) and device.organization_id != user.organization_id:
            return False, "INVALID_OS_SIGNATURE"

    try:
        pub_key = Ed25519PublicKey.from_public_bytes(bytes.fromhex(device.public_key))
        sig_bytes = bytes.fromhex(signature_hex)
        msg_str = f"{station_id}:{ts}:{os_digest}" if os_digest else f"{station_id}:{ts}"
        pub_key.verify(sig_bytes, msg_str.encode("utf-8"))
    except (ValueError, InvalidSignature):
        return False, "INVALID_OS_SIGNATURE"

    StationDevice.objects.filter(id=device.id).update(last_seen_at=now)
    return True, ""


def validate_client_integrity(request) -> tuple[bool, str]:
    """
    Validates client claims against cryptographic hardware attestation.
    Supports:
    1. Per-machine Ed25519 station attestation (X-Station-Id / Timestamp / Signature)
    2. Legacy env-configured TESTIFY_OS_SHARED_SECRET (if set)
    3. Android Capacitor app origin + UA validation
    Returns (is_valid, error_code).
    """
    # 0. Option C Hybrid: Per-machine Ed25519 signature check
    if request.META.get("HTTP_X_STATION_ID"):
        ed_ok, ed_err = verify_station_ed25519_signature(request)
        if not ed_ok:
            return False, ed_err or "INVALID_OS_SIGNATURE"
        return True, ""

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
