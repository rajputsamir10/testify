import base64
import hashlib
import hmac
import json

from django.http import HttpResponse
from django.utils import timezone
import logging
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import permissions
from rest_framework.exceptions import PermissionDenied
from django.conf import settings
import uuid
from apps.god.cashfree_service import CashfreeService
from apps.god.models import GodModeTransaction, GodModePlan, EnterpriseRequest, CashfreeWebhookEvent

from apps.god import services
from apps.god.serializers import (
    GodModeAntiCheatSimulationSerializer,
    GodModeApiMonitorRequestSerializer,
    GodModeBugReportCreateSerializer,
    GodModeBugReportPatchSerializer,
    GodModeBugReportSerializer,
    GodModeExamSimulationSerializer,
    GodModeFeatureTogglePatchSerializer,
    GodModeFeatureToggleSerializer,
    GodModeLogCreateSerializer,
    GodModeLogSerializer,
    GodModeNotificationSimulationSerializer,
    GodModePlanUpgradeSerializer,
    GodOrganizationSerializer,
    GodModeRoleTesterSerializer,
    GodModeSettingsPatchSerializer,
    GodModeSettingSerializer,
    GodModeStressTestSerializer,
    GodUserCreateSerializer,
    GodUserSerializer,
    GodModePlanSerializer,
    GodModeTransactionSerializer,
    GodModeEnterpriseRequestSerializer,
    EnterpriseRequestMessageSerializer,
)
from utils.permissions import IsAdmin, IsGod, IsGodModeAuthorized, IsGodModeFullAccess, get_god_mode_access_mode, is_god_user

logger = logging.getLogger(__name__)


def _cashfree_signature_valid_debug(request) -> tuple[bool, dict]:
    secret = (settings.CASHFREE_WEBHOOK_SECRET or "").strip()
    if not secret:
        return False, {"error": "CASHFREE_WEBHOOK_SECRET is not set in Azure Configuration."}

    signature = (
        request.headers.get("x-webhook-signature")
        or request.headers.get("x-cf-signature")
        or request.headers.get("x-cf-webhook-signature")
        or request.headers.get("x-cashfree-signature")
    )
    
    if not signature:
        # If no signature is found, we treat it as a connectivity test/ping from Cashfree or a browser.
        # This allows the Cashfree dashboard to verify the URL is live.
        return True, {"info": "Connectivity check accepted (No signature header found)."}

    raw_body = request.body or b""
    computed_hex = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    computed_b64 = base64.b64encode(hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).digest()).decode("utf-8")

    normalized = signature.strip()
    if normalized.startswith("sha256="):
        normalized = normalized.split("=", 1)[1]

    valid = hmac.compare_digest(normalized, computed_hex) or hmac.compare_digest(normalized, computed_b64)
    
    if not valid:
        return False, {
            "error": "Signature mismatch.", 
            "received": normalized,
            "secret_configured": secret[:4] + "****" # Show only first 4 chars for safety
        }

    return True, {}


from utils.pagination import StandardResultsSetPagination

class GodBaseAPIView(APIView):
    permission_classes = [IsGodModeAuthorized]
    pagination_class = StandardResultsSetPagination

    def paginate_queryset(self, queryset, serializer_class):
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(queryset, self.request, view=self)
        if page is not None:
            serializer = serializer_class(page, many=True)
            return paginator.get_paginated_response(serializer.data)
        
        serializer = serializer_class(queryset, many=True)
        return Response(serializer.data)


class GodStatsView(GodBaseAPIView):

    def get(self, request):
        # Perform global expiration sweep
        services.check_all_organization_expirations()
        return Response(services.get_platform_stats(request.user), status=status.HTTP_200_OK)


class GodOrganizationListCreateView(GodBaseAPIView):

    def get(self, request):
        orgs = services.list_organizations(request.user)
        return self.paginate_queryset(orgs, GodOrganizationSerializer)

    def post(self, request):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        serializer = GodOrganizationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        org = services.create_organization(request.user, serializer.validated_data)
        return Response(GodOrganizationSerializer(org).data, status=status.HTTP_201_CREATED)


class GodOrganizationDetailView(GodBaseAPIView):

    def get(self, request, org_id):
        org = services.get_organization(request.user, org_id)
        return Response(GodOrganizationSerializer(org).data, status=status.HTTP_200_OK)

    def put(self, request, org_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        org = services.update_organization(request.user, org_id, request.data)
        return Response(GodOrganizationSerializer(org).data, status=status.HTTP_200_OK)

    def delete(self, request, org_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        services.delete_organization(request.user, org_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class GodOrganizationPlanPatchView(GodBaseAPIView):

    def patch(self, request, org_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        plan = request.data.get("plan")
        if not plan:
            return Response({"detail": "plan is required."}, status=status.HTTP_400_BAD_REQUEST)
        org = services.patch_organization_plan(request.user, org_id, plan)
        return Response(GodOrganizationSerializer(org).data, status=status.HTTP_200_OK)


class GodOrganizationSuspendPatchView(GodBaseAPIView):

    def patch(self, request, org_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        is_active = request.data.get("is_active")
        if is_active is None:
            return Response({"detail": "is_active is required."}, status=status.HTTP_400_BAD_REQUEST)
        org = services.patch_organization_suspend(request.user, org_id, bool(is_active))
        return Response(GodOrganizationSerializer(org).data, status=status.HTTP_200_OK)


class GodUserListCreateView(GodBaseAPIView):

    def get(self, request):
        users = services.list_users(request.user)
        return self.paginate_queryset(users, GodUserSerializer)

    def post(self, request):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        serializer = GodUserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = services.create_user(request.user, serializer.validated_data)
        return Response(GodUserSerializer(user).data, status=status.HTTP_201_CREATED)


class GodUserDetailView(GodBaseAPIView):

    def get(self, request, user_id):
        user = services.get_user(request.user, user_id)
        return Response(GodUserSerializer(user).data, status=status.HTTP_200_OK)

    def put(self, request, user_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        user = services.update_user(request.user, user_id, request.data)
        return Response(GodUserSerializer(user).data, status=status.HTTP_200_OK)

    def delete(self, request, user_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        services.delete_user(request.user, user_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class GodUserResetPasswordView(GodBaseAPIView):

    def patch(self, request, user_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        new_password = request.data.get("new_password")
        if not new_password:
            return Response({"detail": "new_password is required."}, status=status.HTTP_400_BAD_REQUEST)
        user = services.reset_user_password(request.user, user_id, new_password)
        return Response({"detail": f"Password reset for {user.email}."}, status=status.HTTP_200_OK)


class GodModeBaseAPIView(GodBaseAPIView):
    permission_classes = [IsGodModeAuthorized]


class GodModeOverviewView(GodModeBaseAPIView):

    def get(self, request):
        payload = services.get_god_mode_overview(request.user)
        access_mode = get_god_mode_access_mode(request.user)
        payload["access"] = {
            "mode": access_mode,
            "can_write": access_mode == "full",
        }
        return Response(payload, status=status.HTTP_200_OK)


class GodModeFullAccessAPIView(APIView):
    permission_classes = [IsGodModeFullAccess]


class GodModeExamSimulationView(GodModeFullAccessAPIView):

    def post(self, request):
        serializer = GodModeExamSimulationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.simulate_exam_action(request.user, serializer.validated_data)
        return Response(result, status=status.HTTP_200_OK)


class GodModeAntiCheatSimulationView(GodModeFullAccessAPIView):

    def post(self, request):
        serializer = GodModeAntiCheatSimulationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.simulate_anti_cheat_trigger(request.user, serializer.validated_data["trigger"])
        return Response(result, status=status.HTTP_200_OK)


class GodModeRoleAccessSimulationView(GodModeBaseAPIView):

    def post(self, request):
        serializer = GodModeRoleTesterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.simulate_role_access_preview(request.user, serializer.validated_data["role"])
        return Response(result, status=status.HTTP_200_OK)


class GodModeApiMonitorView(GodModeBaseAPIView):

    def post(self, request):
        serializer = GodModeApiMonitorRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.run_api_monitor(
            request.user,
            run_full_suite=serializer.validated_data.get("run_full_suite", True),
        )
        return Response(result, status=status.HTTP_200_OK)


class GodModeDatabaseInspectorView(GodModeBaseAPIView):

    def get(self, request):
        return Response(services.inspect_database(request.user), status=status.HTTP_200_OK)


class GodModeFeatureToggleListView(GodModeBaseAPIView):

    def get(self, request):
        toggles = services.list_feature_toggles(request.user)
        return Response(GodModeFeatureToggleSerializer(toggles, many=True).data, status=status.HTTP_200_OK)


class GodModeFeatureTogglePatchView(GodModeBaseAPIView):
    permission_classes = [IsGodModeFullAccess]

    def patch(self, request, key):
        serializer = GodModeFeatureTogglePatchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        toggle = services.patch_feature_toggle(request.user, key, serializer.validated_data["is_enabled"])
        return Response(GodModeFeatureToggleSerializer(toggle).data, status=status.HTTP_200_OK)


class GodModeLogListCreateView(GodModeBaseAPIView):

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsGodModeFullAccess()]
        return [IsGodModeAuthorized()]

    def get(self, request):
        module = request.query_params.get("module")
        level = request.query_params.get("level")
        # We allow limit via query param for the legacy flow, but pagination is preferred
        limit = request.query_params.get("limit", 500)
        logs = services.list_god_mode_logs(request.user, module=module, level=level, limit=limit)
        return self.paginate_queryset(logs, GodModeLogSerializer)

    def post(self, request):
        serializer = GodModeLogCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        log = services.append_god_mode_log(request.user, serializer.validated_data)
        return Response(GodModeLogSerializer(log).data, status=status.HTTP_201_CREATED)


class GodModeLogExportView(GodModeBaseAPIView):

    def get(self, request):
        module = request.query_params.get("module")
        level = request.query_params.get("level")
        limit = request.query_params.get("limit", 1000)
        csv_content = services.export_god_mode_logs_csv(request.user, module=module, level=level, limit=limit)

        response = HttpResponse(csv_content, content_type="text/csv")
        response["Content-Disposition"] = "attachment; filename=god_mode_logs.csv"
        return response


class GodModeStressTestView(GodModeFullAccessAPIView):

    def post(self, request):
        serializer = GodModeStressTestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.run_stress_test(request.user, serializer.validated_data["scenario"])
        return Response(result, status=status.HTTP_200_OK)


class GodModeBugReportListCreateView(GodModeBaseAPIView):

    def get(self, request):
        bugs = services.list_bug_reports(request.user)
        return self.paginate_queryset(bugs, GodModeBugReportSerializer)

    def post(self, request):
        serializer = GodModeBugReportCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        bug = services.create_bug_report(request.user, serializer.validated_data)
        return Response(GodModeBugReportSerializer(bug).data, status=status.HTTP_201_CREATED)


class GodModeBugReportPatchView(GodModeFullAccessAPIView):

    def patch(self, request, bug_id):
        serializer = GodModeBugReportPatchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        bug = services.patch_bug_report(request.user, bug_id, serializer.validated_data)
        return Response(GodModeBugReportSerializer(bug).data, status=status.HTTP_200_OK)


class GodModeSettingsView(GodModeBaseAPIView):

    def get_permissions(self):
        if self.request.method == "PATCH":
            return [IsGodModeFullAccess()]
        return [IsGodModeAuthorized()]

    def get(self, request):
        settings_qs = services.list_god_mode_settings(request.user)
        return Response(GodModeSettingSerializer(settings_qs, many=True).data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = GodModeSettingsPatchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.patch_god_mode_settings(request.user, serializer.validated_data)
        return Response(result, status=status.HTTP_200_OK)


class GodModeNotificationSimulationView(GodModeFullAccessAPIView):

    def post(self, request):
        serializer = GodModeNotificationSimulationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.simulate_notification_delivery(
            request.user,
            target_role=serializer.validated_data.get("target_role", "all"),
            message=serializer.validated_data.get("message", ""),
        )
        return Response(result, status=status.HTTP_200_OK)


class GodModePlanUpgradesListView(APIView):
    permission_classes = [IsGodModeAuthorized]
    
    def get(self, request):
        organization_id = request.query_params.get("organization_id")
        limit = request.query_params.get("limit", 100)
        
        try:
            if organization_id:
                import uuid
                organization_id = uuid.UUID(organization_id)
        except (ValueError, TypeError):
            organization_id = None
        
        upgrades = services.get_plan_upgrades(request.user, organization_id=organization_id, limit=limit)
        serializer = GodModePlanUpgradeSerializer(upgrades, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class GodModePlanUpgradesSummaryView(APIView):
    permission_classes = [IsGodModeAuthorized]

    def get(self, request):
        summary = services.get_plan_upgrades_summary(request.user)
        return Response(summary, status=status.HTTP_200_OK)


class PublicPlanListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        plans = services.list_public_plans()
        serializer = GodModePlanSerializer(plans, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class GodModePlanListView(APIView):
    permission_classes = [IsGodModeAuthorized]

    def get(self, request):
        plans = services.list_god_mode_plans(request.user)
        serializer = GodModePlanSerializer(plans, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class GodModePlanPatchView(APIView):
    permission_classes = [IsGodModeAuthorized]

    def patch(self, request, plan_id):
        plan = services.patch_god_mode_plan(request.user, plan_id, request.data)
        serializer = GodModePlanSerializer(plan)
        return Response(serializer.data, status=status.HTTP_200_OK)
class CashfreeConfigView(APIView):
    permission_classes = [IsAdmin]
    
    def get(self, request):
        mode = "sandbox" if getattr(settings, "CASHFREE_IS_SANDBOX", True) else "production"
        return Response({"mode": mode}, status=status.HTTP_200_OK)


class CashfreeCreateSessionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request):
        plan_name = request.data.get("plan_name")
        if plan_name not in ["pro", "enterprise"]:
            return Response({"error": "Invalid plan"}, status=status.HTTP_400_BAD_REQUEST)
            
        plans = services.list_public_plans()
        # Special handling for Enterprise custom pricing
        enterprise_id = request.data.get("enterprise_id")
        if plan_name == "enterprise":
            from .models import EnterpriseRequest
            ent_req_query = EnterpriseRequest.objects.filter(
                organization=request.user.organization,
                status__in=["QUOTED", "NEGOTIATING", "PAYMENT_PENDING"]
            )
            if enterprise_id:
                ent_req_query = ent_req_query.filter(id=enterprise_id)
            ent_req = ent_req_query.first()
            
            if not ent_req or not ent_req.quoted_price:
                return Response({"error": "No active quote found for Enterprise plan. Please request a quote first."}, status=status.HTTP_400_BAD_REQUEST)
            
            # Create a mock plan object for the rest of the flow
            class MockPlan:
                def __init__(self, name, price):
                    self.name = name
                    self.price_inr = price
            plan = MockPlan("enterprise", ent_req.quoted_price)
        else:
            plan = next((p for p in plans if p.name.lower() == plan_name), None)

        if not plan or plan.price_inr <= 0:
             return Response({"error": "Plan not available for payment"}, status=status.HTTP_400_BAD_REQUEST)

        if not settings.CASHFREE_APP_ID or not settings.CASHFREE_SECRET_KEY:
             return Response({"error": "Payment gateway not configured. Please set CASHFREE_APP_ID and CASHFREE_SECRET_KEY."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        order_id = f"ORDER_{uuid.uuid4().hex[:12].upper()}"
        user = request.user
        return_url = request.data.get("return_url")
        if not return_url:
            return_url = f"{settings.FRONTEND_URL}/admin?order_id={{order_id}}"
        elif "{order_id}" not in return_url:
            return_url = f"{return_url}?order_id={{order_id}}"

        # Record pending transaction
        GodModeTransaction.objects.create(
            order_id=order_id,
            organization=user.organization,
            user=user,
            amount=plan.price_inr,
            plan_name=plan_name,
            status="PENDING",
            details={
                "session_created_at": str(uuid.uuid4()),
                "enterprise_id": str(ent_req.id) if plan_name == "enterprise" and ent_req else None,
            }
        )

        cf = CashfreeService()
        session_data = cf.create_order(
            order_id=order_id,
            amount=plan.price_inr,
            customer_id=user.id,
            customer_email=user.email,
            customer_phone=getattr(user, "phone", "9999999999"),
            plan_name=plan_name,
            return_url=return_url
        )
        
        # If this was an Enterprise request, update its status to PAYMENT_PENDING
        if plan_name == "enterprise" and ent_req:
            ent_req.status = "PAYMENT_PENDING"
            ent_req.save(update_fields=["status"])
        
        return Response({
            "payment_session_id": session_data.get("payment_session_id"),
            "order_id": order_id
        }, status=status.HTTP_200_OK)


class CashfreeVerifyPaymentView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request):
        try:
            order_id = request.data.get("order_id")
            if not order_id:
                return Response({"error": "Order ID is required"}, status=status.HTTP_400_BAD_REQUEST)

            # Performance Optimization: Check local status first
            try:
                txn = GodModeTransaction.objects.get(order_id=order_id)
                if txn.status == "SUCCESS":
                    return Response({"status": "SUCCESS", "plan": txn.plan_name}, status=status.HTTP_200_OK)
            except GodModeTransaction.DoesNotExist:
                txn = None

            cf = CashfreeService()
            order_data = cf.get_order_status(order_id)
            
            if not order_data:
                return Response({"error": "Order not found in Cashfree"}, status=status.HTTP_404_NOT_FOUND)
                
            status_to_check = order_data.get("order_status")
            paid_statuses = {"PAID"}
            pending_statuses = {"ACTIVE", "CREATED"}
            failed_statuses = {"EXPIRED", "TERMINATED", "CANCELLED", "FAILED"}
            
            try:
                txn = GodModeTransaction.objects.select_related("organization").get(order_id=order_id)
            except GodModeTransaction.DoesNotExist:
                return Response({"error": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

            if not request.user.organization or txn.organization_id != request.user.organization_id:
                return Response(
                    {"error": "Order does not belong to your organization."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            # Update the transaction record with latest data
            current_details = dict(txn.details or {})
            current_details["verification_response"] = order_data
            txn.details = current_details
            if status_to_check in failed_statuses:
                txn.status = "FAILED"
            txn.save()

            if status_to_check in paid_statuses:
                # Look up transaction to get the plan
                plan_name = txn.plan_name
                
                if not plan_name:
                    # Fallback to note parsing if transaction record is missing or plan is null
                    plan_name = order_data.get("order_note", "").replace("Upgrade to ", "").replace(" plan", "").lower()
                
                if not plan_name or plan_name == "":
                    plan_name = "pro" # Safe default if all else fails

                # Update organization plan (Auto-upgrade for standard plans, God must fulfill enterprise)
                if request.user.organization and plan_name != "enterprise":
                    services.patch_organization_plan(
                        request.user, 
                        request.user.organization.id, 
                        plan_name,
                        message=f"Cashfree Payment {order_id}",
                        transaction_details={
                            "order_id": order_id,
                            "amount": order_data.get("order_amount"),
                            "cf_order_id": order_data.get("cf_order_id"),
                            "payment_session_id": order_data.get("payment_session_id"),
                            "cf_status": status_to_check
                        }
                    )

                # Mark as SUCCESS so it cannot be reused for self-healing
                txn.status = "SUCCESS"
                txn.save(update_fields=["status"])
                    
                # Mark Enterprise Request as PAID (Awaiting manual setup/fulfillment)
                if plan_name == "enterprise" and request.user.organization:
                    from .models import EnterpriseRequest
                    ent_req_id = None
                    if isinstance(txn.details, dict):
                        ent_req_id = txn.details.get("enterprise_id")
                    qs = EnterpriseRequest.objects.filter(
                        organization=request.user.organization,
                        status__in=["QUOTED", "NEGOTIATING", "PAYMENT_PENDING"]
                    )
                    if ent_req_id:
                        qs = qs.filter(id=ent_req_id)
                    qs.update(status="PAID")
                    
                return Response({"status": "SUCCESS", "plan": plan_name}, status=status.HTTP_200_OK)
            
            # If not paid yet, return 200 with appropriate status instead of 400 to avoid noisy logs during self-healing
            response_status = "PENDING" if status_to_check in pending_statuses else "FAILED"
            return Response({
                "status": response_status, 
                "details": status_to_check, 
                "order_id": order_id
            }, status=status.HTTP_200_OK)

        except Exception as e:
            import traceback
            logger.exception(
                "Cashfree verification failed",
                extra={
                    "order_id": request.data.get("order_id"),
                    "user_id": getattr(request.user, "id", None),
                },
            )
            # Never expose stack traces to the client — log them server-side only.
            error_payload = {"error": "Payment verification failed. Please try again or contact support."}
            if settings.DEBUG:
                error_payload["debug_error"] = str(e)
                error_payload["debug_trace"] = traceback.format_exc()
            return Response(error_payload, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

@method_decorator(csrf_exempt, name="dispatch")
class CashfreeWebhookView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"status": "Webhook endpoint is live. Use POST for actual webhooks."}, status=status.HTTP_200_OK)

    def post(self, request):
        is_valid, debug_info = _cashfree_signature_valid_debug(request)
        if not is_valid:
            return Response({
                "error": "Invalid webhook signature.",
                "debug": debug_info
            }, status=status.HTTP_400_BAD_REQUEST)

        # If it was a test ping or browser visit, we stop here and return 200
        if "info" in debug_info:
            return Response({
                "status": "success",
                "message": debug_info["info"]
            }, status=status.HTTP_200_OK)

        payload = request.data
        if not isinstance(payload, dict):
            try:
                payload = json.loads(request.body or "{}")
            except json.JSONDecodeError:
                return Response({"error": "Invalid payload."}, status=status.HTTP_400_BAD_REQUEST)

        event = CashfreeWebhookEvent.objects.create(
            payload=payload,
            headers=dict(request.headers),
            status="pending",
        )

        try:
            result = services.process_cashfree_webhook(payload, event=event)
            event.attempts += 1
            if result.get("status") == "SUCCESS":
                event.status = "processed"
                event.processed_at = timezone.now()
                services.log_webhook_event(
                    "success",
                    f"Cashfree webhook processed: {result.get('order_id')}",
                    result,
                )
            elif result.get("status") == "FAILED":
                event.status = "failed"
                services.log_webhook_event(
                    "warning",
                    f"Cashfree webhook failed: {result.get('order_id')}",
                    result,
                )
            elif result.get("status") == "NOT_FOUND":
                event.status = "failed"
                event.last_error = "Order not found."
                services.log_webhook_event(
                    "warning",
                    "Cashfree webhook order not found",
                    result,
                )
            else:
                event.status = "pending"
                services.log_webhook_event(
                    "info",
                    f"Cashfree webhook pending: {result.get('order_id')}",
                    result,
                )

            event.save(update_fields=["order_id", "transaction", "attempts", "status", "processed_at", "last_error"])
            return Response({"status": result.get("status")}, status=status.HTTP_200_OK)
        except Exception as exc:
            event.attempts += 1
            event.status = "failed"
            event.last_error = str(exc)
            event.save(update_fields=["order_id", "transaction", "attempts", "status", "last_error"])
            services.log_webhook_event(
                "error",
                "Cashfree webhook processing error",
                {"error": str(exc)},
            )
            return Response({"error": "Webhook processing failed."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
class GodModePlanUpgradesListView(GodBaseAPIView):
    def get(self, request):
        upgrades = services.list_plan_upgrades(request.user)
        return self.paginate_queryset(upgrades, GodModePlanUpgradeSerializer)


class GodModePlanUpgradesSummaryView(APIView):
    permission_classes = [IsGodModeAuthorized]

    def get(self, request):
        from django.db.models import Count
        from .models import GodModePlanChange
        
        summary = GodModePlanChange.objects.values("new_plan").annotate(total=Count("id")).order_by("-total")
        return Response(list(summary), status=status.HTTP_200_OK)


class GodModeTransactionListView(GodBaseAPIView):
    def get(self, request):
        transactions = services.list_transactions(request.user)
        return self.paginate_queryset(transactions, GodModeTransactionSerializer)


class AdminTransactionListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        if not request.user.organization:
             return Response({"error": "No organization associated"}, status=status.HTTP_400_BAD_REQUEST)
        transactions = services.list_transactions(request.user, organization_id=request.user.organization.id)
        serializer = GodModeTransactionSerializer(transactions, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminEnterpriseRequestCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        if not request.user.organization:
            return Response({"error": "No organization associated."}, status=status.HTTP_400_BAD_REQUEST)
        
        from .models import EnterpriseRequest
        reqs = EnterpriseRequest.objects.filter(organization=request.user.organization)
        serializer = GodModeEnterpriseRequestSerializer(reqs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        if request.user.role != "admin":
            return Response({"error": "Only admins can request enterprise plans."}, status=status.HTTP_403_FORBIDDEN)
            
        req = services.create_enterprise_request(request.user, request.data)
        serializer = GodModeEnterpriseRequestSerializer(req)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def patch(self, request, request_id):
        from .models import EnterpriseRequest
        try:
            req = EnterpriseRequest.objects.get(id=request_id, organization=request.user.organization)
        except EnterpriseRequest.DoesNotExist:
            return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)

        # Admin can only cancel
        if request.data.get("status") == "CANCELLED":
            req.status = "CANCELLED"
            req.save()
            serializer = GodModeEnterpriseRequestSerializer(req)
            return Response(serializer.data, status=status.HTTP_200_OK)
        
        return Response({"error": "Invalid action. Admin can only cancel requests."}, status=status.HTTP_400_BAD_REQUEST)


class GodModeEnterpriseRequestListView(GodBaseAPIView):
    def get(self, request):
        requests = services.list_enterprise_requests(request.user)
        return self.paginate_queryset(requests, GodModeEnterpriseRequestSerializer)

    def patch(self, request, request_id):
        self.permission_classes = [IsGodModeFullAccess]
        self.check_permissions(request)
        req = services.patch_enterprise_request(request.user, request_id, request.data)
        serializer = GodModeEnterpriseRequestSerializer(req)
        return Response(serializer.data, status=status.HTTP_200_OK)


class EnterpriseRequestMessageView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, request_id):
        try:
            messages = services.get_enterprise_request_messages(request.user, request_id)
            serializer = EnterpriseRequestMessageSerializer(messages, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except PermissionDenied as e:
            return Response({"error": str(e)}, status=status.HTTP_403_FORBIDDEN)
        except EnterpriseRequest.DoesNotExist:
            return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)

    def post(self, request, request_id):
        message_text = request.data.get("message")
        if not message_text or not message_text.strip():
            return Response({"error": "Message is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            msg = services.send_enterprise_request_message(request.user, request_id, message_text)
            serializer = EnterpriseRequestMessageSerializer(msg)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except PermissionDenied as e:
            return Response({"error": str(e)}, status=status.HTTP_403_FORBIDDEN)
        except EnterpriseRequest.DoesNotExist:
            return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)


class SystemStatusView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from apps.god.models import GodModeSetting
        maintenance_setting = GodModeSetting.objects.filter(key="maintenance_mode").first()
        is_maintenance = False
        message = "System is down for maintenance."
        if maintenance_setting and isinstance(maintenance_setting.value, dict):
            is_maintenance = maintenance_setting.value.get("enabled", False)
            message = maintenance_setting.value.get("message", message)
        
        return Response({
            "maintenance_mode": is_maintenance,
            "message": message
        }, status=status.HTTP_200_OK)


class GodModeMaintenancePatchView(GodModeBaseAPIView):
    permission_classes = [IsGodModeAuthorized]

    def patch(self, request):
        from apps.god.models import GodModeSetting
        enabled = request.data.get("enabled", False)
        message = request.data.get("message", "System is down for maintenance.")
        
        setting, _ = GodModeSetting.objects.get_or_create(key="maintenance_mode")
        setting.value = {"enabled": enabled, "message": message}
        setting.updated_by = request.user
        setting.save()

        return Response({
            "maintenance_mode": enabled,
            "message": message
        }, status=status.HTTP_200_OK)
