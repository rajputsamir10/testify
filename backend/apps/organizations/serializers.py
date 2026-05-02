from rest_framework import serializers

from apps.organizations.models import Organization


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
