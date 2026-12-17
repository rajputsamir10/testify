from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import NotFound

from apps.attempts.models import Attempt
from apps.exams.models import Exam
from apps.notifications.models import Notification

UPCOMING_EXAM_WINDOW_MINUTES = 5


def _seed_upcoming_exam_notifications(user):
    if not user or getattr(user, "role", None) != "student":
        return

    if not user.organization or not user.organization.is_active:
        return

    if not user.department_id:
        return

    now = timezone.now()
    window_end = now + timedelta(minutes=UPCOMING_EXAM_WINDOW_MINUTES)

    course_filter = Q(course__isnull=True)
    if user.course_id:
        course_filter = course_filter | Q(course_id=user.course_id)

    submitted_exam_ids = Attempt.objects.filter(
        student=user,
        status="submitted",
    ).values_list("exam_id", flat=True)

    exams = (
        Exam.objects.filter(
            organization_id=user.organization_id,
            department_id=user.department_id,
            is_published=True,
            start_time__gt=now,
            start_time__lte=window_end,
            end_time__gte=now,
            start_time__gte=user.created_at,
        )
        .filter(course_filter)
        .exclude(id__in=submitted_exam_ids)
    )

    for exam in exams:
        message = f"Your exam '{exam.title}' starts in {UPCOMING_EXAM_WINDOW_MINUTES} minutes."
        already_sent = Notification.objects.filter(
            recipient=user,
            notif_type="exam_starting",
            message=message,
        ).exists()
        if already_sent:
            continue

        Notification.objects.create(
            organization=user.organization,
            recipient=user,
            notif_type="exam_starting",
            message=message,
        )


def list_notifications(user):
    _seed_upcoming_exam_notifications(user)
    return Notification.objects.filter(recipient=user).order_by("-created_at")


def mark_read(user, notif_id):
    notif = Notification.objects.filter(id=notif_id, recipient=user).first()
    if not notif:
        raise NotFound("Notification not found.")
    notif.is_read = True
    notif.save(update_fields=["is_read"])
    return notif


def mark_all_read(user):
    updated = Notification.objects.filter(recipient=user, is_read=False).update(is_read=True)
    return {"updated": updated}


def unread_count(user):
    _seed_upcoming_exam_notifications(user)
    return Notification.objects.filter(recipient=user, is_read=False).count()
