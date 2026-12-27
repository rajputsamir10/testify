from django.conf import settings
from rest_framework import serializers

from apps.organizations.models import Organization, StationDevice


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "slug",
            "email",
            "logo",
            "plan",
            "plan_expires_at",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "slug", "created_at"]


class OrganizationPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ["id", "name", "plan", "plan_expires_at", "is_active"]


class StationDeviceSerializer(serializers.ModelSerializer):
    approved_by_name = serializers.CharField(source="approved_by.full_name", read_only=True, default=None)
    is_verified_build = serializers.SerializerMethodField()

    def get_is_verified_build(self, obj):
        approved_hashes = [h.strip().lower() for h in getattr(settings, "APPROVED_OS_IMAGE_HASHES", []) if h.strip()]
        if approved_hashes:
            return bool(obj.os_digest and obj.os_digest.lower() in approved_hashes)
        att = obj.hardware_attestation or {}
        return bool(obj.os_digest and att.get("squashfs_ro"))

    class Meta:
        model = StationDevice
        fields = [
            "id",
            "label",
            "mode",
            "status",
            "pairing_code",
            "os_digest",
            "hardware_attestation",
            "is_verified_build",
            "approved_by_name",
            "last_seen_at",
            "expires_at",
            "created_at",
        ]
        read_only_fields = fields
