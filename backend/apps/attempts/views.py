# Copyright (c) 2026 Sharkgrid. All rights reserved.
from django.conf import settings
from django.utils import timezone
from django.utils.decorators import method_decorator
from django_ratelimit.decorators import ratelimit
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.attempts import services
from apps.attempts.serializers import (
    AvailableExamSerializer,
    PlaygroundGenerateRequestSerializer,
    PlaygroundQuestionSerializer,
    PlaygroundSessionSerializer,
    PlaygroundSubmitRequestSerializer,
    StudentAnswerSerializer,
    StudentAttemptSerializer,
    StudentProfileSerializer,
    StudentResultSerializer,
)
from apps.questions.serializers import StudentMCQOptionSerializer
from utils.permissions import IsStudent, SameOrganization, IsAdminOrTeacher
from utils.pagination import StandardResultsSetPagination
import re
from utils.security import verify_testify_os_signature, validate_client_integrity


class StudentProfileView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        profile = services.get_profile(request.user)
        return Response(StudentProfileSerializer(profile).data, status=status.HTTP_200_OK)


class StudentProfilePhotoView(APIView):
    permission_classes = [IsStudent]

    def patch(self, request):
        photo = request.FILES.get("profile_photo")
        if not photo:
            return Response(
                {"detail": "profile_photo file is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        profile = services.update_profile_photo(request.user, photo)
        return Response(StudentProfileSerializer(profile).data, status=status.HTTP_200_OK)


class AvailableExamsView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        exams = services.list_available_exams(request.user)
        return Response(AvailableExamSerializer(exams, many=True).data, status=status.HTTP_200_OK)


class StartExamView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, exam_id):
        is_valid, error_code = validate_client_integrity(request)
        if not is_valid:
            if error_code == "INVALID_OS_SIGNATURE":
                return Response(
                    {
                        "detail": "Cryptographic hardware attestation failed. The Testify OS security signature is invalid or forged.",
                        "code": "INVALID_OS_SIGNATURE",
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )
            elif error_code == "SECURE_CLIENT_REQUIRED":
                return Response(
                    {
                        "detail": "Exams must be taken via Testify OS (Bootable Live USB) or the Testify Android App. Standard web browsers are prohibited.",
                        "code": "SECURE_CLIENT_REQUIRED",
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        attempt = services.start_exam(request.user, exam_id)

        # Record immutable Terms & Proctoring consent log in database
        consent_record = {
            "type": "terms_and_proctoring_consent",
            "terms_agreed": bool(request.data.get("terms_agreed", True)),
            "terms_version": str(request.data.get("terms_version", "2.1")),
            "agreed_at": timezone.now().isoformat(),
            "candidate_id": str(request.user.id),
            "candidate_email": getattr(request.user, "email", ""),
            "device_fingerprint": request.data.get("device_fingerprint", ""),
            "client_ip": request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[0].strip() or request.META.get("REMOTE_ADDR", ""),
        }
        current_logs = attempt.violation_log or []
        if not any(isinstance(entry, dict) and entry.get("type") == "terms_and_proctoring_consent" for entry in current_logs):
            current_logs.insert(0, consent_record)
            attempt.violation_log = current_logs
            attempt.save(update_fields=["violation_log"])

        return Response(StudentAttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)


class RemainingTimeView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, attempt_id):
        remaining_seconds = services.get_remaining_seconds(request.user, attempt_id)
        return Response({"remaining_seconds": remaining_seconds}, status=status.HTTP_200_OK)


class AttemptAnswersView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, attempt_id):
        answers = services.get_attempt_answers(request.user, attempt_id)
        return Response(StudentAnswerSerializer(answers, many=True).data, status=status.HTTP_200_OK)


class StudentQuestionOptionsView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, question_id):
        options = services.list_question_options_for_student(request.user, question_id)
        return Response(StudentMCQOptionSerializer(options, many=True).data, status=status.HTTP_200_OK)


class UpdateAnswerView(APIView):
    permission_classes = [IsStudent]

    def put(self, request, answer_id):
        is_valid, error_code = validate_client_integrity(request)
        if not is_valid:
            msg = (
                "Your Testify OS build did not pass integrity verification (OS_TAMPERED)."
                if error_code == "OS_TAMPERED"
                else "Secure Testify OS or Android client is required."
                if error_code == "SECURE_CLIENT_REQUIRED"
                else "Cryptographic hardware attestation failed. The Testify OS security signature is invalid or forged."
            )
            return Response({"detail": msg, "code": error_code}, status=status.HTTP_403_FORBIDDEN)
        answer = services.update_answer(request.user, answer_id, request.data)
        return Response(StudentAnswerSerializer(answer).data, status=status.HTTP_200_OK)


class RunCodingAnswerView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, answer_id):
        result = services.run_coding_answer(request.user, answer_id, request.data)
        return Response(result, status=status.HTTP_200_OK)


class SubmitAttemptView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, attempt_id):
        is_valid, error_code = validate_client_integrity(request)
        if not is_valid:
            msg = (
                "Your Testify OS build did not pass integrity verification (OS_TAMPERED)."
                if error_code == "OS_TAMPERED"
                else "Secure Testify OS or Android client is required."
                if error_code == "SECURE_CLIENT_REQUIRED"
                else "Cryptographic hardware attestation failed. The Testify OS security signature is invalid or forged."
            )
            return Response({"detail": msg, "code": error_code}, status=status.HTTP_403_FORBIDDEN)
        attempt = services.submit_attempt(request.user, attempt_id, auto=False)
        return Response(StudentAttemptSerializer(attempt).data, status=status.HTTP_200_OK)


class AutoSubmitAttemptView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, attempt_id):
        attempt = services.auto_submit_attempt(request.user, attempt_id)
        return Response(StudentAttemptSerializer(attempt).data, status=status.HTTP_200_OK)


class ViolationView(APIView):
    permission_classes = [IsStudent, SameOrganization]

    def post(self, request, attempt_id):
        attempt = services.get_attempt_for_student(request.user, attempt_id)
        self.check_object_permissions(request, attempt)
        reason = request.data.get("reason", "proctoring_violation")
        image_snapshot = request.data.get("image_snapshot")
        result = services.record_violation(
            request.user,
            attempt_id,
            reason=reason,
            attempt=attempt,
            image_snapshot=image_snapshot,
            issued_by="ai",
        )
        return Response(result, status=status.HTTP_200_OK)


class StudentHeartbeatView(APIView):
    permission_classes = [IsStudent, SameOrganization]

    def post(self, request, attempt_id):
        frame_data = request.data.get("frame_data")
        current_question_index = request.data.get("current_question_index", 1)
        client_type = request.data.get("client_type")
        result = services.record_student_heartbeat(
            request.user,
            attempt_id,
            frame_data=frame_data,
            current_question_index=current_question_index,
            client_type=client_type,
        )
        return Response(result, status=status.HTTP_200_OK)


class LiveExamMonitorView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def get(self, request, exam_id):
        data = services.get_live_exam_monitor_data(request.user, exam_id)
        return Response(data, status=status.HTTP_200_OK)


class TeacherWarningView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def post(self, request, attempt_id):
        message = request.data.get("message", "Please follow examination rules.")
        result = services.teacher_issue_warning(request.user, attempt_id, message)
        return Response(result, status=status.HTTP_200_OK)


class TeacherManualViolationView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def post(self, request, attempt_id):
        reason = request.data.get("reason", "teacher_observed_violation")
        image_snapshot = request.data.get("image_snapshot")
        result = services.teacher_manual_violation(
            request.user,
            attempt_id,
            reason=reason,
            image_snapshot=image_snapshot,
        )
        return Response(result, status=status.HTTP_200_OK)


class TeacherTerminateAttemptView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def post(self, request, attempt_id):
        reason = request.data.get("reason", "teacher_terminated_for_cheating")
        result = services.teacher_terminate_attempt(request.user, attempt_id, reason=reason)
        return Response(result, status=status.HTTP_200_OK)


class TeacherRevokeViolationView(APIView):
    permission_classes = [IsAdminOrTeacher]

    def post(self, request, attempt_id):
        reason = request.data.get("reason", "Dismissed by invigilator")
        result = services.teacher_revoke_violation(request.user, attempt_id, reason=reason)
        return Response(result, status=status.HTTP_200_OK)


class WebRTCSignalingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, attempt_id):
        payload = request.data.get("payload", {})
        result = services.handle_webrtc_signaling(request.user, attempt_id, payload)
        return Response(result, status=status.HTTP_200_OK)


class StudentResultsView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        results = services.list_results(request.user)
        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(results, request)
        if page is not None:
            serializer = StudentResultSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)
        return Response(StudentResultSerializer(results, many=True).data, status=status.HTTP_200_OK)


class StudentResultDetailView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, result_id):
        result = services.get_result(request.user, result_id)
        return Response(StudentResultSerializer(result).data, status=status.HTTP_200_OK)


class StudentResultReviewView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, result_id):
        result, answers = services.get_result_review(request.user, result_id)
        return Response(
            {
                "result": StudentResultSerializer(result).data,
                "answers": StudentAnswerSerializer(answers, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class StudentResultDownloadView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, result_id):
        fmt = request.query_params.get("format")
        if not fmt:
            return Response({"detail": "format query param is required."}, status=status.HTTP_400_BAD_REQUEST)
        return services.download_result(request.user, result_id, fmt)


class PlaygroundGenerateView(APIView):
    permission_classes = [IsStudent]

    @method_decorator(
        ratelimit(
            key="ip",
            rate=settings.PLAYGROUND_IP_RATE_LIMIT,
            method="POST",
            block=True,
        )
    )
    @method_decorator(
        ratelimit(
            key="user_or_ip",
            rate=settings.PLAYGROUND_STUDENT_RATE_LIMIT,
            method="POST",
            block=True,
        )
    )
    def post(self, request):
        serializer = PlaygroundGenerateRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        session = services.generate_playground_session(
            request.user,
            topic=serializer.validated_data["topic"],
            difficulty=serializer.validated_data["difficulty"],
            question_count=serializer.validated_data["question_count"],
            question_type=serializer.validated_data["question_type"],
        )
        _, questions, answer_map = services.get_playground_questions_with_answers(
            request.user,
            session.id,
        )

        return Response(
            {
                "session": PlaygroundSessionSerializer(session).data,
                "questions": PlaygroundQuestionSerializer(
                    questions,
                    many=True,
                    context={
                        "answer_map": answer_map,
                        "include_solutions": False,
                    },
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


class PlaygroundSessionListView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        sessions = services.list_playground_sessions(request.user)
        return Response(PlaygroundSessionSerializer(sessions, many=True).data, status=status.HTTP_200_OK)


class PlaygroundSessionDetailView(APIView):
    permission_classes = [IsStudent]

    def get(self, request, session_id):
        session, questions, answer_map = services.get_playground_questions_with_answers(
            request.user,
            session_id,
        )
        include_solutions = session.status == "submitted"

        return Response(
            {
                "session": PlaygroundSessionSerializer(session).data,
                "questions": PlaygroundQuestionSerializer(
                    questions,
                    many=True,
                    context={
                        "answer_map": answer_map,
                        "include_solutions": include_solutions,
                    },
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class PlaygroundSubmitView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, session_id):
        serializer = PlaygroundSubmitRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        session = services.submit_playground_session(
            request.user,
            session_id,
            serializer.validated_data["answers"],
        )
        _, questions, answer_map = services.get_playground_questions_with_answers(
            request.user,
            session.id,
        )

        return Response(
            {
                "session": PlaygroundSessionSerializer(session).data,
                "questions": PlaygroundQuestionSerializer(
                    questions,
                    many=True,
                    context={
                        "answer_map": answer_map,
                        "include_solutions": True,
                    },
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class PlaygroundSummaryView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        return Response(services.get_playground_summary(request.user), status=status.HTTP_200_OK)
