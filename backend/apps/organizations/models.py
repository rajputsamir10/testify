import uuid

from django.conf import settings
from django.db import models
from slugify import slugify
from utils.validators import validate_image_file


class Organization(models.Model):
    PLAN_CHOICES = [
        ("free", "Free"),
        ("pro", "Pro"),
        ("enterprise", "Enterprise"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, max_length=250)
    email = models.EmailField(unique=True)
    logo = models.ImageField(upload_to="testify/org_logos/", null=True, blank=True, validators=[validate_image_file])
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES, default="free")
    plan_expires_at = models.DateTimeField(null=True, blank=True)
    auto_downgrade = models.BooleanField(default=True, help_text="If False, the plan won't be auto-downgraded by the sweep")
    is_active = models.BooleanField(default=True)
    custom_limits = models.JSONField(default=dict, blank=True, help_text="Organization-specific limit overrides set by God users.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.plan})"

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1
            while Organization.objects.filter(slug=slug).exclude(id=self.id).exists():
                counter += 1
                slug = f"{base_slug}-{counter}"
            self.slug = slug
        super().save(*args, **kwargs)


class StationDevice(models.Model):
    """Enrolled lab PCs and ephemeral BYOD Testify OS stations verified via Ed25519."""

    MODE_CHOICES = [
        ("enrolled", "Pre-Enrolled Lab PC"),
        ("ephemeral", "Ephemeral BYOD Session"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending Approval"),
        ("approved", "Approved"),
        ("revoked", "Revoked"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name="station_devices"
    )
    label = models.CharField(max_length=120, default="Testify OS Station")
    public_key = models.TextField(help_text="Hex-encoded 32-byte Ed25519 public key")
    os_digest = models.CharField(
        max_length=128,
        blank=True,
        default="",
        help_text="SHA-256 integrity digest of the booted Testify OS image/cmdline",
    )
    hardware_attestation = models.JSONField(
        default=dict,
        blank=True,
        help_text="Boot attestation telemetry (tpm_present, secure_boot, squashfs_ro, lockdown)",
    )
    pairing_code = models.CharField(max_length=12, blank=True, default="", db_index=True)
    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default="ephemeral")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_stations",
    )
    last_seen_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.label} [{self.mode}:{self.status}]"
