# Copyright (c) 2026 Sharkgrid. All rights reserved.
from django.utils.decorators import method_decorator
from django_ratelimit.decorators import ratelimit
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations import services
from apps.organizations.serializers import OrganizationSerializer, StationDeviceSerializer
from utils.permissions import IsAdminOrGod, IsAdminOrTeacher


class AdminOrganizationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        org = services.get_organization_for_admin(request.user)
        return Response(OrganizationSerializer(org).data, status=status.HTTP_200_OK)

    def put(self, request):
        org = services.update_organization_for_admin(request.user, request.data)
        return Response(OrganizationSerializer(org).data, status=status.HTTP_200_OK)


class AdminOrganizationStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(services.get_organization_stats(request.user), status=status.HTTP_200_OK)


class AdminOrganizationPlanView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        org = services._get_admin_org(request.user)
        # Perform the auto-downgrade check logic if needed (it's inside get_organization_plan but we'll call it here)
        plan_data = services.get_organization_plan(request.user)
        from apps.organizations.serializers import OrganizationPlanSerializer
        return Response(OrganizationPlanSerializer(org).data, status=status.HTTP_200_OK)


class AdminOrganizationPlanUpgradeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return Response(
            {"detail": "Direct upgrades are disabled. Please use the secure payment gateway."},
            status=status.HTTP_403_FORBIDDEN
        )


class AdminDailyStationKeyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = services.get_or_create_daily_station_key(request.user, force_regenerate=False)
        return Response(data, status=status.HTTP_200_OK)

    def post(self, request):
        data = services.get_or_create_daily_station_key(request.user, force_regenerate=True)
        return Response(data, status=status.HTTP_200_OK)


class AdminDownloadTestifyOSView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = services.get_testify_os_download_url(request.user)
        return Response(data, status=status.HTTP_200_OK)


class VerifyStationKeyView(APIView):
    permission_classes = []  # Publicly callable by Testify OS Kiosk hardware

    @method_decorator(ratelimit(key="ip", rate="10/m", method="POST", block=True))
    def post(self, request):
        station_key = request.data.get("station_key")
        result = services.verify_station_key(station_key)
        status_code = status.HTTP_200_OK if result.get("valid") else status.HTTP_400_BAD_REQUEST
        return Response(result, status=status_code)


class RegisterEphemeralStationView(APIView):
    """Method 1 (BYOD Live ISO): registers an ephemeral in-RAM Ed25519 keypair as pending approval."""

    permission_classes = []

    @method_decorator(ratelimit(key="ip", rate="10/m", method="POST", block=True))
    def post(self, request):
        device = services.register_ephemeral_station(
            station_key=request.data.get("station_key"),
            public_key=request.data.get("public_key"),
            label=request.data.get("label", "BYOD Live ISO"),
            os_digest=request.data.get("os_digest", ""),
            hardware_attestation=request.data.get("hardware_attestation"),
        )
        return Response(StationDeviceSerializer(device).data, status=status.HTTP_201_CREATED)


class StationStatusView(APIView):
    """Public polling endpoint for BYOD Live ISO awaiting invigilator approval."""

    permission_classes = []

    @method_decorator(ratelimit(key="ip", rate="30/m", method="GET", block=True))
    def get(self, request, station_id):
        data = services.get_station_status(station_id)
        return Response(data, status=status.HTTP_200_OK)


class StationListView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def get(self, request):
        devices = services.list_org_stations(request.user)
        return Response(StationDeviceSerializer(devices, many=True).data, status=status.HTTP_200_OK)


class EnrollLabStationView(APIView):
    """Method 2 (Fixed Lab PCs / College USBs): Admin pre-enrolls a permanent Ed25519 public key."""

    permission_classes = [IsAdminOrGod]

    def post(self, request):
        device = services.enroll_lab_station(
            request.user,
            label=request.data.get("label", "Lab Station"),
            public_key=request.data.get("public_key"),
            os_digest=request.data.get("os_digest", ""),
            hardware_attestation=request.data.get("hardware_attestation"),
        )
        return Response(StationDeviceSerializer(device).data, status=status.HTTP_201_CREATED)


class ApproveStationView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def post(self, request, station_id):
        device = services.approve_station(request.user, station_id)
        return Response(StationDeviceSerializer(device).data, status=status.HTTP_200_OK)


class RevokeStationView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def post(self, request, station_id):
        device = services.revoke_station(request.user, station_id)
        return Response(StationDeviceSerializer(device).data, status=status.HTTP_200_OK)
