from datetime import timedelta
import secrets

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from django.db.models import Count
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.attempts.models import Attempt
from apps.exams.models import Exam
from apps.organizations.models import Organization, StationDevice
from apps.results.models import Result
from apps.accounts.models import CustomUser


def _get_admin_org(user):
    if user.role != "admin":
        raise PermissionDenied("Only admin can access this endpoint.")
    if not user.organization:
        raise ValidationError({"organization": "Admin user is not linked to organization."})
    return user.organization


def get_organization_for_admin(user):
    return _get_admin_org(user)


def update_organization_for_admin(user, payload):
    org = _get_admin_org(user)
    allowed_fields = ["name", "email", "logo"]
    for field in allowed_fields:
        if field in payload:
            setattr(org, field, payload[field])
    org.save()
    return org


def get_organization_stats(user):
    org = _get_admin_org(user)
    users_by_role = list(
        CustomUser.objects.filter(organization=org).values("role").annotate(total=Count("id"))
    )
    return {
        "organization_id": org.id,
        "organization_name": org.name,
        "users_total": CustomUser.objects.filter(organization=org).count(),
        "users_by_role": users_by_role,
        "departments_total": org.departments.count(),
        "courses_total": org.courses.count(),
        "exams_total": Exam.objects.filter(organization=org).count(),
        "attempts_total": Attempt.objects.filter(organization=org).count(),
        "results_total": Result.objects.filter(organization=org).count(),
    }


def get_organization_plan(user):
    org = _get_admin_org(user)
    
    # Check for expiration
    from django.utils import timezone
    if org.plan != "free" and org.plan_expires_at and org.plan_expires_at < timezone.now():
        org.plan = "free"
        org.plan_expires_at = None
        org.save(update_fields=["plan", "plan_expires_at"])
    
    return {
        "plan": org.plan,
        "is_active": org.is_active,
        "plan_expires_at": org.plan_expires_at,
    }


def upgrade_organization_plan(user, plan):
    org = _get_admin_org(user)
    
    # Only allow upgrading from free to pro or enterprise
    # Or from pro to enterprise
    valid_upgrades = {
        "free": ["pro", "enterprise"],
        "pro": ["enterprise"],
        "enterprise": [],
    }
    
    if plan not in valid_upgrades.get(org.plan, []):
        raise ValidationError({
            "plan": f"Cannot upgrade from {org.plan} to {plan}"
        })
    
    org.plan = plan
    org.save(update_fields=["plan"])
    return org


def get_or_create_daily_station_key(user, force_regenerate=False):
    org = _get_admin_org(user)
    if org.plan not in ["pro", "enterprise"] or not org.is_active:
        raise PermissionDenied("Daily Station Keys require an active Institutional Pro or Enterprise subscription.")

    import secrets
    import string
    from django.utils import timezone

    today_str = timezone.now().strftime("%Y-%m-%d")
    limits = dict(getattr(org, "custom_limits", {}) or {})
    key_data = dict(limits.get("daily_station_key", {}) or {})
    history = list(limits.get("station_key_history", []) or [])
    history_set = set(history)

    # Re-use today's key unless forced to regenerate or missing or key format outdated
    current_key = key_data.get("key", "")
    key_needs_update = (
        force_regenerate
        or key_data.get("date") != today_str
        or not current_key
        or len(current_key.split("-")) != 3  # Ensure TK-XXXX-XXXX format
    )

    if key_needs_update:
        if current_key:
            history_set.add(current_key)

        # Collect active keys across all other organizations to guarantee global uniqueness
        active_keys_today = set()
        for other_org in Organization.objects.filter(is_active=True).exclude(id=org.id):
            other_limits = getattr(other_org, "custom_limits", {}) or {}
            other_key_data = other_limits.get("daily_station_key", {}) or {}
            if other_key_data.get("date") == today_str and other_key_data.get("key"):
                active_keys_today.add(other_key_data.get("key"))

        alphabet = string.ascii_uppercase + string.digits
        new_key = None
        # Cryptographic generation loop: CSPRNG guaranteed against collisions (2.82 Trillion space)
        for _ in range(100):
            part1 = "".join(secrets.choice(alphabet) for _ in range(4))
            part2 = "".join(secrets.choice(alphabet) for _ in range(4))
            candidate = f"TK-{part1}-{part2}"
            if candidate not in active_keys_today and candidate not in history_set:
                new_key = candidate
                break

        if not new_key:
            # Fallback if theoretical loop exhaustion
            part1 = "".join(secrets.choice(alphabet) for _ in range(4))
            part2 = "".join(secrets.choice(alphabet) for _ in range(4))
            new_key = f"TK-{part1}-{part2}"

        # Maintain capped history (last 500 keys)
        if current_key and current_key not in history:
            history.append(current_key)
        if len(history) > 500:
            history = history[-500:]

        key_data = {
            "date": today_str,
            "key": new_key,
            "created_at": timezone.now().isoformat(),
        }
        limits["daily_station_key"] = key_data
        limits["station_key_history"] = history
        org.custom_limits = limits
        org.save(update_fields=["custom_limits"])

    return {
        "station_key": key_data["key"],
        "date": key_data["date"],
        "organization_name": org.name,
        "plan": org.plan,
    }


def verify_station_key(station_key):
    clean_input = str(station_key or "").strip().upper()
    if not clean_input:
        return {"valid": False, "message": "Station Key is required."}

    # Normalize input for flexible entry (e.g. "TK-XXXX-XXXX", "TKXXXXXXXX", or "XXXX-XXXX")
    stripped_input = clean_input.replace(" ", "").replace("-", "")
    if stripped_input.startswith("TK"):
        stripped_input = stripped_input[2:]

    from django.utils import timezone
    today_str = timezone.now().strftime("%Y-%m-%d")

    # Search organizations with active paid plans
    orgs = Organization.objects.filter(is_active=True, plan__in=["pro", "enterprise"])
    for org in orgs:
        limits = getattr(org, "custom_limits", {}) or {}
        key_data = limits.get("daily_station_key", {}) or {}
        active_key = str(key_data.get("key", "")).strip().upper()

        if key_data.get("date") == today_str and active_key:
            stripped_active = active_key.replace(" ", "").replace("-", "")
            if stripped_active.startswith("TK"):
                stripped_active = stripped_active[2:]

            if clean_input == active_key or stripped_input == stripped_active:
                return {
                    "valid": True,
                    "organization_id": str(org.id),
                    "organization_name": org.name,
                    "message": "Station Verified",
                }

    return {
        "valid": False,
        "message": "Invalid or expired Station Key. Please contact your Institution Admin.",
    }


def get_testify_os_download_url(user):
    org = _get_admin_org(user)
    if org.plan not in ["pro", "enterprise"] or not org.is_active:
        raise PermissionDenied("Testify OS Bare-Metal ISO download requires an active Institutional Pro or Enterprise subscription.")

    import os
    import requests
    from django.conf import settings

    github_token = getattr(settings, "GITHUB_TOKEN", None) or os.environ.get("GITHUB_TOKEN", "")
    repo = getattr(settings, "GITHUB_REPOSITORY", None) or os.environ.get("GITHUB_REPOSITORY", "")
    if not repo:
        raise ValidationError({"detail": "GITHUB_REPOSITORY is not configured."})

    headers = {"Accept": "application/vnd.github.v3+json"}
    if github_token:
        headers["Authorization"] = f"token {github_token}"

    release_url = f"https://api.github.com/repos/{repo}/releases/latest"
    try:
        res = requests.get(release_url, headers=headers, timeout=10)
    except Exception as err:
        raise ValidationError({"detail": f"Failed to contact release server: {str(err)}"})

    if res.status_code != 200:
        raise ValidationError({"detail": f"Could not retrieve Testify OS release ({res.status_code}). Please verify release assets."})

    release_data = res.json()
    assets = release_data.get("assets", [])
    iso_asset = next((a for a in assets if a.get("name") == "testify-os-x86_64.iso"), None)
    if not iso_asset:
        raise ValidationError({"detail": "Testify OS ISO asset not found in release."})

    asset_id = iso_asset.get("id")
    asset_url = f"https://api.github.com/repos/{repo}/releases/assets/{asset_id}"
    headers_asset = {"Accept": "application/octet-stream"}
    if github_token:
        headers_asset["Authorization"] = f"token {github_token}"

    try:
        asset_res = requests.get(asset_url, headers=headers_asset, allow_redirects=False, timeout=10)
        if asset_res.status_code in [301, 302, 307] and "Location" in asset_res.headers:
            return {
                "download_url": asset_res.headers["Location"],
                "filename": "testify-os-x86_64.iso",
                "size_bytes": iso_asset.get("size", 0),
            }
    except Exception:
        pass

    return {
        "download_url": iso_asset.get("browser_download_url"),
        "filename": "testify-os-x86_64.iso",
        "size_bytes": iso_asset.get("size", 0),
    }


def _validate_ed25519_public_key(public_key_hex: str) -> str:
    cleaned = str(public_key_hex or "").strip().lower()
    if len(cleaned) != 64:
        raise ValidationError({"public_key": "Invalid Ed25519 public key (expected 64 hex chars)."})
    try:
        Ed25519PublicKey.from_public_bytes(bytes.fromhex(cleaned))
    except Exception:
        raise ValidationError({"public_key": "Malformed Ed25519 public key."})
    return cleaned


def enroll_lab_station(user, label: str, public_key: str) -> StationDevice:
    if getattr(user, "role", None) not in ("admin", "god"):
        raise PermissionDenied("Only admin or god can pre-enroll lab stations.")
    if not getattr(user, "organization_id", None):
        raise ValidationError({"organization": "Admin user is not linked to an organization."})

    cleaned_key = _validate_ed25519_public_key(public_key)
    station_label = str(label or "Lab Station").strip()[:120] or "Lab Station"

    return StationDevice.objects.create(
        organization=user.organization,
        label=station_label,
        public_key=cleaned_key,
        mode="enrolled",
        status="approved",
        approved_by=user,
        expires_at=None,
    )


def register_ephemeral_station(station_key: str, public_key: str, label: str = "") -> StationDevice:
    verification = verify_station_key(station_key)
    if not verification.get("valid"):
        raise ValidationError({"station_key": verification.get("message", "Invalid Station Key.")})

    org = Organization.objects.get(id=verification["organization_id"])
    cleaned_key = _validate_ed25519_public_key(public_key)
    station_label = str(label or "BYOD Live ISO").strip()[:120] or "BYOD Live ISO"
    pairing_code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))

    return StationDevice.objects.create(
        organization=org,
        label=station_label,
        public_key=cleaned_key,
        pairing_code=pairing_code,
        mode="ephemeral",
        status="pending",
        expires_at=timezone.now() + timedelta(hours=12),
    )


def get_station_status(station_id) -> dict:
    device = StationDevice.objects.filter(id=station_id).first()
    if not device:
        raise NotFound("Station not found.")

    if device.expires_at and device.expires_at <= timezone.now() and device.status == "approved":
        device.status = "revoked"
        device.save(update_fields=["status"])

    return {
        "station_id": str(device.id),
        "status": device.status,
        "mode": device.mode,
        "label": device.label,
        "pairing_code": device.pairing_code,
        "expires_at": device.expires_at.isoformat() if device.expires_at else None,
    }


def list_org_stations(user):
    if getattr(user, "role", None) not in ("admin", "teacher", "god"):
        raise PermissionDenied("Unauthorized.")
    qs = StationDevice.objects.select_related("approved_by")
    if user.role != "god":
        qs = qs.filter(organization_id=user.organization_id)
    return qs.order_by("-created_at")[:200]


def approve_station(user, station_id) -> StationDevice:
    if getattr(user, "role", None) not in ("admin", "teacher", "god"):
        raise PermissionDenied("Only staff can approve stations.")
    qs = StationDevice.objects.all()
    if user.role != "god":
        qs = qs.filter(organization_id=user.organization_id)
    device = qs.filter(id=station_id).first()
    if not device:
        raise NotFound("Station not found.")

    device.status = "approved"
    device.approved_by = user
    if device.mode == "ephemeral" and (not device.expires_at or device.expires_at <= timezone.now()):
        device.expires_at = timezone.now() + timedelta(hours=12)
    device.save(update_fields=["status", "approved_by", "expires_at"])
    return device


def revoke_station(user, station_id) -> StationDevice:
    if getattr(user, "role", None) not in ("admin", "teacher", "god"):
        raise PermissionDenied("Only staff can revoke stations.")
    qs = StationDevice.objects.all()
    if user.role != "god":
        qs = qs.filter(organization_id=user.organization_id)
    device = qs.filter(id=station_id).first()
    if not device:
        raise NotFound("Station not found.")

    device.status = "revoked"
    device.save(update_fields=["status"])
    return device
