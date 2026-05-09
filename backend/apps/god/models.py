import uuid

from django.conf import settings
from django.db import models
from utils.validators import validate_image_file
from apps.organizations.models import Organization


class GodModeFeatureToggle(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    key = models.CharField(max_length=80, unique=True)
    label = models.CharField(max_length=120)
    description = models.TextField(blank=True, default="")
    is_enabled = models.BooleanField(default=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="god_mode_updated_toggles",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return f"{self.key}={self.is_enabled}"


class GodModeLog(models.Model):
    LEVEL_CHOICES = [
        ("info", "Info"),
        ("success", "Success"),
        ("warning", "Warning"),
        ("error", "Error"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.CharField(max_length=80)
    level = models.CharField(max_length=12, choices=LEVEL_CHOICES, default="info")
    message = models.TextField()
    details = models.JSONField(blank=True, default=dict)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="god_mode_logs",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.module} {self.level}: {self.message[:50]}"


class GodModeBugReport(models.Model):
    SEVERITY_CHOICES = [
        ("low", "Low"),
        ("medium", "Medium"),
        ("high", "High"),
        ("critical", "Critical"),
    ]
    STATUS_CHOICES = [
        ("open", "Open"),
        ("in_progress", "In Progress"),
        ("resolved", "Resolved"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=220)
    module = models.CharField(max_length=80)
    severity = models.CharField(max_length=12, choices=SEVERITY_CHOICES, default="medium")
    steps_to_reproduce = models.TextField()
    screenshot = models.ImageField(upload_to="testify/god_mode/bug_reports/", null=True, blank=True, validators=[validate_image_file])
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="open")
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="god_mode_assigned_bugs",
    )
    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="god_mode_reported_bugs",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.severity})"


class GodModeSetting(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    key = models.CharField(max_length=80, unique=True)
    value = models.JSONField(default=dict)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="god_mode_settings_updates",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return self.key


class GodModePlan(models.Model):
    PLAN_CHOICES = [
        ("free", "Free"),
        ("pro", "Pro"),
        ("enterprise", "Enterprise"),
    ]
    PERIOD_CHOICES = [
        ("monthly", "Monthly"),
        ("yearly", "Yearly"),
        ("forever", "Forever"),
    ]
    name = models.CharField(max_length=20, choices=PLAN_CHOICES, unique=True)
    price_inr = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    period = models.CharField(max_length=50, default="Forever")
    period_type = models.CharField(max_length=20, choices=PERIOD_CHOICES, default="forever")
    duration_days = models.IntegerField(default=30, help_text="Number of days the plan is valid for")
    description = models.TextField(blank=True)
    features = models.JSONField(default=list)
    limits = models.JSONField(default=dict, help_text="Specific resource limits (e.g. max_users, max_exams)")
    is_featured = models.BooleanField(default=False)
    cta_text = models.CharField(max_length=50, default="Get Started")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["price_inr"]

    def __str__(self):
        return f"{self.get_name_display()} - ₹{self.price_inr}"


class GodModeTransaction(models.Model):
    STATUS_CHOICES = [
        ("SUCCESS", "Success"),
        ("FAILED", "Failed"),
        ("PENDING", "Pending"),
    ]
    order_id = models.CharField(max_length=100, unique=True)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="transactions")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    plan_name = models.CharField(max_length=50)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING")
    created_at = models.DateTimeField(auto_now_add=True)
    details = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_id} - {self.organization.name} ({self.status})"


class CashfreeWebhookEvent(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("processed", "Processed"),
        ("failed", "Failed"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order_id = models.CharField(max_length=100, blank=True, default="")
    transaction = models.ForeignKey(
        GodModeTransaction,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="webhook_events",
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    attempts = models.IntegerField(default=0)
    last_error = models.TextField(blank=True, default="")
    payload = models.JSONField(default=dict, blank=True)
    headers = models.JSONField(default=dict, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-received_at"]

    def __str__(self):
        suffix = self.order_id or "unknown"
        return f"Cashfree webhook {suffix} ({self.status})"


class GodModePlanChange(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="plan_changes")
    old_plan = models.CharField(max_length=50)
    new_plan = models.CharField(max_length=50)
    reason = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "God Mode Plan Change"
        verbose_name_plural = "God Mode Plan Changes"

    def __str__(self):
        return f"{self.organization.name}: {self.old_plan} -> {self.new_plan}"


class EnterpriseRequest(models.Model):
    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("QUOTED", "Quoted"),
        ("NEGOTIATING", "Negotiating"),
        ("PAYMENT_PENDING", "Payment Pending"),
        ("PAID", "Paid"),
        ("FULFILLED", "Fulfilled"),
        ("REJECTED", "Rejected"),
        ("CANCELLED", "Cancelled"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="enterprise_requests")
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="submitted_enterprise_requests")
    requirements = models.TextField(help_text="Detailed requirements for the custom plan")
    contact_email = models.EmailField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PENDING")
    quoted_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    
    # Custom Limits for Enterprise
    max_admins = models.IntegerField(default=5)
    max_teachers = models.IntegerField(default=50)
    max_students = models.IntegerField(default=500)
    max_exams = models.IntegerField(default=100)
    custom_features = models.JSONField(default=dict, blank=True)
    duration_days = models.IntegerField(default=30, help_text="Duration of the plan in days once fulfilled")

    admin_notes = models.TextField(blank=True, null=True, help_text="Notes from God regarding this request")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Enterprise Request"
        verbose_name_plural = "Enterprise Requests"


class EnterpriseRequestMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    request = models.ForeignKey(EnterpriseRequest, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="enterprise_messages")
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name = "Enterprise Request Message"
        verbose_name_plural = "Enterprise Request Messages"

    def __str__(self):
        return f"Msg by {self.sender.email} on {self.request.id}"
