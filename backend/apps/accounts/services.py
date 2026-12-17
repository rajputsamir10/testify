import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.cache import cache
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Count
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException, NotFound, PermissionDenied, ValidationError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import CustomUser, OTPCode, AdminSignupVerification
from apps.departments.models import Course, Department
from apps.notifications.models import Notification
from apps.organizations.models import Organization
from utils.email_utils import send_platform_email, send_platform_email_async
from utils.plan_limits import ensure_user_role_limit
from utils.token_utils import CustomTokenObtainPairSerializer

logger = logging.getLogger(__name__)

MAX_FAILED_LOGINS = 10
LOCK_MINUTES = 30
OTP_MINUTES = 10
ADMIN_SIGNUP_OTP_MINUTES = 10


class LockedAccountError(APIException):
    status_code = status.HTTP_423_LOCKED
    default_detail = "Account locked. Try again later."


def _generate_tokens(user: CustomUser) -> dict:
    refresh = CustomTokenObtainPairSerializer.get_token(user)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def _normalized_email(email: str) -> str:
    return str(email or "").strip().lower()


def _admin_signup_otp_cache_key(email: str) -> str:
    return f"admin_signup_otp:{_normalized_email(email)}"


def _admin_signup_verified_cache_key(email: str) -> str:
    return f"admin_signup_verified:{_normalized_email(email)}"


def _is_admin_signup_verified(email: str) -> bool:
    """Check DB instead of cache — works across all Gunicorn workers."""
    record = AdminSignupVerification.objects.filter(
        email=_normalized_email(email),
        is_verified=True,
    ).first()
    if not record:
        return False
    from django.utils import timezone
    return timezone.now() < record.expires_at


def _clear_admin_signup_verification(email: str):
    AdminSignupVerification.objects.filter(email=_normalized_email(email)).delete()


def _lock_user(user: CustomUser):
    user.locked_until = timezone.now() + timedelta(minutes=LOCK_MINUTES)
    user.save(update_fields=["locked_until"])
    Notification.objects.create(
        organization=user.organization,
        recipient=user,
        notif_type="account_locked",
        message=f"Your account has been locked until {user.locked_until} due to repeated failed logins.",
    )


def _check_lockout(user: CustomUser):
    if user.locked_until and user.locked_until > timezone.now():
        raise LockedAccountError(
            detail=f"Account locked. Try again after {user.locked_until.isoformat()}."
        )


def _on_failed_login(user: CustomUser):
    user.failed_login_count += 1
    if user.failed_login_count >= MAX_FAILED_LOGINS:
        logger.warning("Account locked after max login failures: %s", user.email)
        user.failed_login_count = MAX_FAILED_LOGINS
        user.save(update_fields=["failed_login_count"])
        _lock_user(user)
    else:
        user.save(update_fields=["failed_login_count"])


def _on_success_login(user: CustomUser):
    if user.failed_login_count != 0 or user.locked_until is not None:
        user.failed_login_count = 0
        user.locked_until = None
        user.save(update_fields=["failed_login_count", "locked_until"])


def _authenticate_user(user: CustomUser, password: str, device_fingerprint: str = None, force: bool = False) -> dict:
    _check_lockout(user)

    if not user.check_password(password):
        _on_failed_login(user)
        logger.info("Failed login attempt for %s", user.email)
        raise ValidationError({"detail": "Invalid credentials."})

    # Device fingerprinting enforcement for Student and Teacher
    if user.role in ["student", "teacher"] and not force:
        if user.device_fingerprint and device_fingerprint and user.device_fingerprint != device_fingerprint:
            logger.info("Device conflict for user=%s. Existing: %s, New: %s", user.email, user.device_fingerprint, device_fingerprint)
            return {
                "already_logged_in": True,
                "user_id": str(user.id),
                "message": "Already logged in on another device."
            }

    if user.two_factor_enabled:
        pre_auth_token = secrets.token_urlsafe(32)
        cache.set(f"2fa_pre_auth:{pre_auth_token}", str(user.id), timeout=300)
        return {
            "requires_2fa": True,
            "user_id": str(user.id),
            "pre_auth_token": pre_auth_token,
        }

    # Update fingerprint for student/teacher if no 2FA
    if user.role in ["student", "teacher"] and device_fingerprint:
        user.device_fingerprint = device_fingerprint
        user.save(update_fields=["device_fingerprint"])

    _on_success_login(user)
    logger.info("Successful login for %s (device: %s)", user.email, device_fingerprint)
    send_platform_email_async(
        user.email,
        "Testify login alert",
        (
            f"Hi {user.full_name},\n\n"
            f"A login to your Testify account was detected at {timezone.now().isoformat()} "
            f"on device: {device_fingerprint or 'unknown'}.\n"
            "If this was not you, please reset your password immediately.\n\n"
            "- Testify"
        ),
    )
    return _generate_tokens(user)


def verify_login_2fa(
    user_id: str,
    token: str,
    device_fingerprint: str = None,
    pre_auth_token: str = None,
) -> dict:
    from apps.accounts.two_factor import verify_totp_token

    if not pre_auth_token:
        raise ValidationError({"detail": "2FA session expired. Please log in again."})

    cached_user_id = cache.get(f"2fa_pre_auth:{pre_auth_token}")
    if not cached_user_id or str(cached_user_id) != str(user_id):
        raise ValidationError({"detail": "Invalid or expired 2FA session. Please log in again."})

    try:
        user = CustomUser.objects.get(id=user_id)
    except (CustomUser.DoesNotExist, ValueError):
        raise ValidationError({"detail": "Invalid user session."})

    if not user.two_factor_enabled or not user.two_factor_secret:
        raise ValidationError({"detail": "2FA is not enabled for this account."})

    if not verify_totp_token(user.two_factor_secret, token):
        raise ValidationError({"detail": "Invalid 2FA code."})

    cache.delete(f"2fa_pre_auth:{pre_auth_token}")

    # Update fingerprint after successful 2FA
    if user.role in ["student", "teacher"] and device_fingerprint:
        user.device_fingerprint = device_fingerprint
        user.save(update_fields=["device_fingerprint"])

    _on_success_login(user)
    logger.info("Successful 2FA login for %s (device: %s)", user.email, device_fingerprint)
    return {"user": user, **_generate_tokens(user)}


def setup_2fa(user: CustomUser) -> dict:
    from apps.accounts.two_factor import generate_totp_secret, get_totp_uri, generate_qr_code_base64

    if not user.two_factor_secret:
        user.two_factor_secret = generate_totp_secret()
        user.save(update_fields=["two_factor_secret"])

    uri = get_totp_uri(user.email, user.two_factor_secret)
    qr_code = generate_qr_code_base64(uri)

    return {
        "secret": user.two_factor_secret,
        "qr_code": qr_code
    }


def activate_2fa(user: CustomUser, token: str):
    from apps.accounts.two_factor import verify_totp_token

    if not user.two_factor_secret:
        raise ValidationError({"detail": "2FA setup not initiated."})

    if not verify_totp_token(user.two_factor_secret, token):
        raise ValidationError({"detail": "Invalid verification code."})

    user.two_factor_enabled = True
    user.save(update_fields=["two_factor_enabled"])
    logger.info("2FA activated for %s", user.email)


def disable_2fa(user: CustomUser, password: str):
    if not user.check_password(password):
        raise ValidationError({"password": "Incorrect password."})

    user.two_factor_enabled = False
    user.two_factor_secret = None
    user.save(update_fields=["two_factor_enabled", "two_factor_secret"])
    logger.info("2FA disabled for %s", user.email)


def _send_welcome_email(user: CustomUser):
    send_platform_email(
        user.email,
        "Welcome to Testify",
        (
            f"Hi {user.full_name},\n\n"
            "Your Testify account has been created successfully.\n"
            "You can now sign in and start using the platform.\n\n"
            "- Testify"
        ),
    )


def request_admin_signup_otp(email: str) -> str:
    normalized_email = _normalized_email(email)
    if not normalized_email:
        raise ValidationError({"email": "Email is required."})

    existing_user = CustomUser.objects.filter(email__iexact=normalized_email).first()
    if existing_user:
        if existing_user.is_active:
            logger.info("Admin signup OTP blocked — active account exists: %s", normalized_email)
            raise ValidationError({"email": "This email is already registered. Please login instead."})
        else:
            logger.info("Admin signup OTP blocked — deactivated account: %s", normalized_email)
            raise ValidationError({"email": "This account has been deactivated. Please contact support."})

    otp = f"{secrets.randbelow(1000000):06d}"

    # Upsert the DB record — replace any previous attempt for this email
    AdminSignupVerification.objects.update_or_create(
        email=normalized_email,
        defaults={
            "otp_code": otp,
            "is_verified": False,
            "expires_at": timezone.now() + timedelta(minutes=ADMIN_SIGNUP_OTP_MINUTES),
        },
    )

    send_platform_email(
        normalized_email,
        "Testify admin signup verification code",
        (
            "Your Testify admin signup verification code is "
            f"{otp}. It expires in {ADMIN_SIGNUP_OTP_MINUTES} minutes."
        ),
    )
    logger.info("Admin signup OTP issued for %s", normalized_email)
    return normalized_email


def verify_admin_signup_otp(email: str, submitted_code: str):
    normalized_email = _normalized_email(email)
    if not normalized_email:
        raise ValidationError({"email": "Email is required."})

    record = AdminSignupVerification.objects.filter(email=normalized_email).first()
    if not record or not record.is_otp_valid():
        raise ValidationError({"detail": "Invalid or expired verification code."})

    if str(submitted_code or "").strip() != str(record.otp_code):
        raise ValidationError({"detail": "Invalid or expired verification code."})

    # Mark as verified in the database — visible to all workers
    record.is_verified = True
    record.otp_code = ""  # Clear the OTP now it's used
    record.expires_at = timezone.now() + timedelta(minutes=ADMIN_SIGNUP_OTP_MINUTES)
    record.save(update_fields=["is_verified", "otp_code", "expires_at"])


def admin_signup(data: dict) -> dict:
    email = _normalized_email(data["email"])

    if not _is_admin_signup_verified(email):
        raise ValidationError({"detail": "Please verify your email with OTP before signup."})

    if CustomUser.objects.filter(email__iexact=email).exists():
        logger.info("Admin signup rejected for existing email: %s", email)
        raise ValidationError({"detail": "Unable to create account."})

    if Organization.objects.filter(email=data["organization_email"]).exists():
        logger.info("Admin signup rejected for existing organization email: %s", data["organization_email"])
        raise ValidationError({"detail": "Unable to create account."})

    with transaction.atomic():
        org = Organization.objects.create(
            name=data["organization_name"],
            email=data["organization_email"],
            plan="free",
        )
        user = CustomUser.objects.create_user(
            full_name=data["full_name"],
            email=email,
            password=data["password"],
            role="admin",
            organization=org,
            is_staff=True,
        )

    _clear_admin_signup_verification(email)
    _send_welcome_email(user)

    tokens = _generate_tokens(user)
    return {"user": user, "organization": org, **tokens}


def admin_login(email: str, password: str) -> dict:
    normalized_email = _normalized_email(email)
    qs = CustomUser.objects.filter(email__iexact=normalized_email, role="admin")
    count = qs.count()

    if count == 0:
        logger.info("Admin login failed for %s", normalized_email)
        raise ValidationError({"detail": "Invalid credentials."})
    if count > 1:
        logger.warning("Admin login ambiguity for %s", normalized_email)
        raise ValidationError({"detail": "Invalid credentials."})

    user = qs.first()
    return {"user": user, **_authenticate_user(user, password)}


def teacher_login(teacher_id: str, password: str, device_fingerprint: str = None, force: bool = False) -> dict:
    qs = CustomUser.objects.filter(
        role="teacher",
        teacher_id=teacher_id,
        organization__is_active=True,
    )
    count = qs.count()

    if count == 0:
        logger.info("Teacher login failed for teacher_id=%s", teacher_id)
        raise ValidationError({"detail": "Invalid credentials."})
    if count > 1:
        logger.warning("Teacher login ambiguity for teacher_id=%s", teacher_id)
        raise ValidationError({"detail": "Invalid credentials."})

    user = qs.first()
    return {"user": user, **_authenticate_user(user, password, device_fingerprint=device_fingerprint, force=force)}


def student_login(roll_number: str, password: str, device_fingerprint: str = None, force: bool = False) -> dict:
    qs = CustomUser.objects.filter(
        role="student",
        roll_number=roll_number,
        organization__is_active=True,
    )
    count = qs.count()

    if count == 0:
        logger.info("Student login failed for roll_number=%s", roll_number)
        raise ValidationError({"detail": "Invalid credentials."})
    if count > 1:
        logger.warning("Student login ambiguity for roll_number=%s", roll_number)
        raise ValidationError({"detail": "Invalid credentials."})

    user = qs.first()
    return {"user": user, **_authenticate_user(user, password, device_fingerprint=device_fingerprint, force=force)}


def god_login(email: str, password: str, access_key: str = None) -> dict:
    if not settings.GOD_ACCESS_KEY or access_key != settings.GOD_ACCESS_KEY:
        logger.warning("Invalid god access key attempt for %s", email)
        raise ValidationError({"detail": "Invalid access key."})

    normalized_email = _normalized_email(email)
    qs = CustomUser.objects.filter(email__iexact=normalized_email, role="god")
    count = qs.count()

    if count == 0:
        logger.info("God login failed for %s", normalized_email)
        raise ValidationError({"detail": "Invalid credentials."})
    if count > 1:
        logger.warning("God login ambiguity for %s", normalized_email)
        raise ValidationError({"detail": "Invalid credentials."})

    user = qs.first()
    return {"user": user, **_authenticate_user(user, password)}


def logout_user(refresh_token: str):
    try:
        token = RefreshToken(refresh_token)
        token.blacklist()
    except Exception as exc:
        raise ValidationError({"detail": "Invalid refresh token."}) from exc


def change_password(user: CustomUser, old_password: str, new_password: str):
    if not user.check_password(old_password):
        raise ValidationError({"old_password": "Old password is incorrect."})

    user.set_password(new_password)
    user.save(update_fields=["password"])
    Notification.objects.create(
        organization=user.organization,
        recipient=user,
        notif_type="password_changed",
        message="Your password has been changed successfully.",
    )


def _resolve_user_for_forgot_password(identifier: str, role: str = None) -> CustomUser:
    cleaned = str(identifier).strip()

    if not cleaned:
        raise ValidationError({"identifier": "Identifier is required."})

    if "@" in cleaned:
        qs = CustomUser.objects.filter(email__iexact=cleaned)
        if role:
            role_match = qs.filter(role=role).first()
            if role_match:
                return role_match
        first_match = qs.first()
        if first_match:
            return first_match
        logger.info("Password reset requested for unknown email: %s", cleaned)
        return None

    teacher_matches = list(CustomUser.objects.filter(teacher_id=cleaned))
    roll_matches = list(CustomUser.objects.filter(roll_number=cleaned))
    matches = teacher_matches + [user for user in roll_matches if user not in teacher_matches]

    if not matches:
        logger.info("Password reset requested for unknown identifier: %s", cleaned)
        return None

    if role:
        for u in matches:
            if u.role == role:
                return u

    return matches[0]


def forgot_password(identifier: str, role: str = None):
    user = _resolve_user_for_forgot_password(identifier, role=role)
    if not user:
        raise ValidationError({"identifier": "No active account found with this email, roll number, or teacher ID."})

    email = user.email

    raw_code = f"{secrets.randbelow(1000000):06d}"
    now = timezone.now()
    expires_at = now + timedelta(minutes=OTP_MINUTES)

    OTPCode.objects.filter(user=user, is_used=False).update(is_used=True)
    otp = OTPCode.objects.create(
        user=user,
        code=make_password(raw_code),
        expires_at=expires_at,
    )

    logger.info("Password reset OTP issued for %s (%s)", email, user.role)

    try:
        send_mail(
            subject="Testify password reset OTP",
            message=f"Your OTP is {raw_code}. It expires in {OTP_MINUTES} minutes.",
            from_email=None,
            recipient_list=[email],
            fail_silently=False,
        )
    except Exception as exc:
        logger.error("Failed to send OTP email to %s: %s", email, exc)
        from django.conf import settings
        if not getattr(settings, 'DEBUG', False):
            raise ValidationError({"detail": f"Failed to deliver email: {str(exc)}. Please verify your mail provider credentials."})

    return email


def verify_otp(email: str, submitted_code: str, role: str = None) -> str:
    qs = CustomUser.objects.filter(email__iexact=email)
    if role:
        user = qs.filter(role=role).first()
    else:
        user = qs.first()

    if not user:
        raise ValidationError({"detail": "Invalid or expired OTP."})

    otp = OTPCode.objects.filter(user=user, is_used=False).order_by("-created_at").first()
    if not otp:
        raise ValidationError({"detail": "Invalid or expired OTP."})

    if not otp.is_valid():
        otp.is_used = True
        otp.save(update_fields=["is_used"])
        raise ValidationError({"detail": "Invalid or expired OTP."})

    if not check_password(submitted_code, otp.code):
        otp.attempts += 1
        if otp.attempts >= 3:
            otp.is_used = True
        otp.save(update_fields=["attempts", "is_used"])
        raise ValidationError({"detail": "Invalid or expired OTP."})

    otp.is_used = True
    otp.save(update_fields=["is_used"])

    reset_token = secrets.token_urlsafe(32)
    cache.set(
        f"password_reset_token:{reset_token}",
        {"user_id": str(user.id), "email": user.email},
        timeout=OTP_MINUTES * 60,
    )
    return reset_token


def reset_password(email: str, reset_token: str, new_password: str, role: str = None):
    qs = CustomUser.objects.filter(email__iexact=email)
    if role:
        user = qs.filter(role=role).first()
    else:
        user = qs.first()

    if not user:
        raise ValidationError({"detail": "Unable to reset password."})

    if not reset_token:
        raise ValidationError({"detail": "Unable to reset password."})

    cached_payload = cache.get(f"password_reset_token:{reset_token}")
    if not cached_payload:
        raise ValidationError({"detail": "Unable to reset password."})

    if str(cached_payload.get("email")).lower() != str(email).lower():
        raise ValidationError({"detail": "Unable to reset password."})

    user.set_password(new_password)
    user.failed_login_count = 0
    user.locked_until = None
    user.save(update_fields=["password", "failed_login_count", "locked_until"])

    Notification.objects.create(
        organization=user.organization,
        recipient=user,
        notif_type="password_changed",
        message="Your password has been reset successfully.",
    )

    cache.delete(f"password_reset_token:{reset_token}")


def get_user_me(user: CustomUser) -> CustomUser:
    return user


def list_admin_users(current_user: CustomUser):
    if current_user.role not in ["admin", "god"]:
        raise PermissionDenied("Only admin or god can list organization users.")
    god_emails = CustomUser.objects.filter(role="god").values_list("email", flat=True)
    queryset = CustomUser.objects.exclude(role="god").exclude(email__in=god_emails).select_related(
        "organization", "department", "course"
    )
    if current_user.role != "god":
        queryset = queryset.filter(organization_id=current_user.organization_id)
    return queryset.order_by("-created_at")


def create_org_user(current_user: CustomUser, payload: dict) -> CustomUser:
    if current_user.role not in ["admin", "god"]:
        raise PermissionDenied("Only admin or god can create users.")

    organization = payload.get("organization")
    if current_user.role != "god":
        organization = current_user.organization

    if not organization:
        raise ValidationError({"organization": "Organization is required."})

    role = payload["role"]
    email = payload.get("email")

    if not email:
        raise ValidationError({"email": "email is required."})

    if current_user.role != "god":
        from utils.plan_limits import ensure_user_role_limit
        ensure_user_role_limit(organization, role)

    department = None
    course = None

    if payload.get("department_id"):
        department = Department.objects.filter(
            id=payload["department_id"], organization=organization
        ).first()
        if not department:
            raise ValidationError({"department_id": "Invalid department for organization."})

    if payload.get("course_id"):
        course = Course.objects.filter(id=payload["course_id"], organization=organization).first()
        if not course:
            raise ValidationError({"course_id": "Invalid course for organization."})

    user = CustomUser.objects.create_user(
        full_name=payload["full_name"],
        email=email,
        password=payload["password"],
        role=role,
        organization=organization,
        department=department,
        course=course,
        batch_year=payload.get("batch_year"),
        roll_number=payload.get("roll_number"),
        teacher_id=payload.get("teacher_id"),
        is_staff=role in ["admin", "teacher"],
    )
    _send_welcome_email(user)
    return user


def delete_org_user(current_user: CustomUser, user_id):
    if current_user.role not in ["admin", "god"]:
        raise PermissionDenied("Only admin or god can delete users.")
    qs = CustomUser.objects.exclude(role="god")
    if current_user.role != "god":
        qs = qs.filter(organization_id=current_user.organization_id)

    user = qs.filter(id=user_id).first()
    if not user:
        raise NotFound("User not found.")

    # Guard: An admin cannot remove themselves if they are the last admin of the organization
    if current_user.id == user.id and user.role == 'admin' and current_user.role != 'god':
        admin_count = CustomUser.objects.filter(
            organization_id=user.organization_id, 
            role='admin'
        ).count()
        if admin_count <= 1:
            raise ValidationError({
                "detail": "You cannot delete your own account because you are the only admin in this organization."
            })

    user.delete()


def reset_user_password(current_user: CustomUser, user_id, new_password: str):
    if current_user.role not in ["admin", "god"]:
        raise PermissionDenied("Only admin or god can reset user passwords.")
    qs = CustomUser.objects.exclude(role="god")
    if current_user.role != "god":
        qs = qs.filter(organization_id=current_user.organization_id)

    user = qs.filter(id=user_id).first()
    if not user:
        raise NotFound("User not found.")

    user.set_password(new_password)
    user.failed_login_count = 0
    user.locked_until = None
    user.save(update_fields=["password", "failed_login_count", "locked_until"])
    return user


def platform_user_counts():
    return CustomUser.objects.values("role").annotate(total=Count("id"))
