
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'testify_backend.settings')
django.setup()

from apps.organizations.models import Organization
from apps.god.models import GodModeTransaction, GodModePlanChange

print("--- Organizations Plans ---")
for org in Organization.objects.all():
    print(f"Org: {org.name} | Plan: {org.plan}")

print("\n--- Recent Transactions ---")
for txn in GodModeTransaction.objects.all().order_by('-created_at')[:5]:
    print(f"Order: {txn.order_id} | Plan: {txn.plan_name} | Status: {txn.status} | Org: {txn.organization.name}")

print("\n--- Recent Plan Changes ---")
for change in GodModePlanChange.objects.all().order_by('-created_at')[:5]:
    print(f"Org: {change.organization.name} | Old: {change.old_plan} | New: {change.new_plan}")
