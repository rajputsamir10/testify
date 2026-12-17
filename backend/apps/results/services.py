from rest_framework.exceptions import PermissionDenied

from apps.results.models import Result


def list_results_for_exam(user, exam_id):
    if getattr(user, "role", None) not in ["admin", "teacher", "god"]:
        raise PermissionDenied("Unauthorized.")
    qs = Result.objects.filter(exam_id=exam_id).select_related("student", "exam")
    if user.role != "god":
        qs = qs.filter(organization_id=user.organization_id)
    return qs
