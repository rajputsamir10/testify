from rest_framework.exceptions import ValidationError
from django.apps import apps

def get_org_plan_limits(organization):
    """
    Fetches the limits JSON from the GodModePlan model and merges it with 
    organization-specific custom_limits overrides.
    """
    if organization:
        try:
            organization.refresh_from_db(fields=['plan', 'custom_limits'])
        except Exception:
            pass # Handle cases where org might not be in DB yet or deleted

    plan_name = (organization.plan if organization else "free") or "free"
    GodModePlan = apps.get_model('god', 'GodModePlan')
    
    # Start with an empty dict
    final_limits = {}
    
    # 1. Load global plan defaults
    try:
        plan_obj = GodModePlan.objects.get(name=plan_name)
        if plan_obj.limits:
            final_limits.update(plan_obj.limits)
    except GodModePlan.DoesNotExist:
        pass
        
    # 2. Overlay organization-specific custom_limits
    if organization and hasattr(organization, 'custom_limits') and organization.custom_limits:
        final_limits.update(organization.custom_limits)
        
    return final_limits

def ensure_user_role_limit(organization, role):
    """
    Checks if the number of users with a specific role exceeds the limit.
    """
    limits = get_org_plan_limits(organization)
    
    # Map roles to their limit keys
    limit_key_map = {
        'admin': 'max_admins',
        'teacher': 'max_teachers',
        'student': 'max_students'
    }
    
    key = limit_key_map.get(role.lower())
    if not key:
        return # No limit defined for this role

    max_count = limits.get(key, -1)
    if max_count == -1:
        return # Unlimited

    from apps.accounts.models import CustomUser
    current_count = CustomUser.objects.filter(organization=organization, role=role.lower()).count()
    
    if current_count >= max_count:
        raise ValidationError({
            "detail": f"{role.title()} limit reached ({max_count}) for {organization.plan} plan. "
                      f"Please upgrade to add more {role.title()}s."
        })

def ensure_exam_limit(organization):
    """
    Checks if the total number of exams created this month 
    exceeds the max_exams limit.
    """
    limits = get_org_plan_limits(organization)
    max_exams = limits.get('max_exams', -1)
    
    if max_exams == -1:
        return # Unlimited

    from apps.exams.models import Exam
    from django.utils import timezone
    
    # Check exams created in the current month
    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    current_count = Exam.objects.filter(
        organization=organization,
        created_at__gte=month_start
    ).count()
    
    if current_count >= max_exams:
        raise ValidationError({
            "detail": f"Monthly exam limit reached ({max_exams}) for {organization.plan} plan."
        })
