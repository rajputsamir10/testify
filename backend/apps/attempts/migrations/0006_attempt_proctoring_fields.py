# Generated manually to align Attempt model with database columns
import uuid
from django.db import migrations, models


def add_columns_if_missing(apps, schema_editor):
    vendor = schema_editor.connection.vendor
    with schema_editor.connection.cursor() as cursor:
        if vendor == "postgresql":
            cursor.execute("""
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name=\'attempts_attempt\' AND column_name=\'proctoring_secret\'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN proctoring_secret UUID DEFAULT gen_random_uuid() NOT NULL;
                    END IF;
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name=\'attempts_attempt\' AND column_name=\'last_heartbeat_at\'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN last_heartbeat_at TIMESTAMP WITH TIME ZONE NULL;
                    END IF;
                END $$;
            """)
        elif vendor == "sqlite":
            cursor.execute("PRAGMA table_info(attempts_attempt);")
            cols = [row[1] for row in cursor.fetchall()]
            if "proctoring_secret" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN proctoring_secret char(32) NULL;")
            if "last_heartbeat_at" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN last_heartbeat_at datetime NULL;")


class Migration(migrations.Migration):

    dependencies = [
        ("attempts", "0005_attempt_violation_log"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.AddField(
                    model_name="attempt",
                    name="proctoring_secret",
                    field=models.UUIDField(default=uuid.uuid4, editable=False),
                ),
                migrations.AddField(
                    model_name="attempt",
                    name="last_heartbeat_at",
                    field=models.DateTimeField(blank=True, null=True),
                ),
            ],
            database_operations=[
                migrations.RunPython(add_columns_if_missing, reverse_code=migrations.RunPython.noop),
            ],
        ),
    ]
