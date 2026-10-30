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
                        WHERE table_name='attempts_attempt' AND column_name='teacher_warning'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN teacher_warning TEXT DEFAULT '' NOT NULL;
                    END IF;
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name='attempts_attempt' AND column_name='latest_frame'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN latest_frame TEXT DEFAULT '' NOT NULL;
                    END IF;
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name='attempts_attempt' AND column_name='current_question_index'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN current_question_index INTEGER DEFAULT 1 NOT NULL;
                    END IF;
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name='attempts_attempt' AND column_name='client_type'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN client_type VARCHAR(50) DEFAULT 'web' NOT NULL;
                    END IF;
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name='attempts_attempt' AND column_name='webrtc_signaling'
                    ) THEN
                        ALTER TABLE attempts_attempt ADD COLUMN webrtc_signaling JSONB DEFAULT '{}'::jsonb NOT NULL;
                    END IF;
                END $$;
            """)
        elif vendor == "sqlite":
            cursor.execute("PRAGMA table_info(attempts_attempt);")
            cols = [row[1] for row in cursor.fetchall()]
            if "teacher_warning" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN teacher_warning text DEFAULT '' NOT NULL;")
            if "latest_frame" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN latest_frame text DEFAULT '' NOT NULL;")
            if "current_question_index" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN current_question_index integer DEFAULT 1 NOT NULL;")
            if "client_type" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN client_type varchar(50) DEFAULT 'web' NOT NULL;")
            if "webrtc_signaling" not in cols:
                cursor.execute("ALTER TABLE attempts_attempt ADD COLUMN webrtc_signaling text DEFAULT '{}' NOT NULL;")


class Migration(migrations.Migration):

    dependencies = [
        ("attempts", "0006_attempt_proctoring_fields"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.AddField(
                    model_name="attempt",
                    name="teacher_warning",
                    field=models.TextField(blank=True, default=""),
                ),
                migrations.AddField(
                    model_name="attempt",
                    name="latest_frame",
                    field=models.TextField(blank=True, default=""),
                ),
                migrations.AddField(
                    model_name="attempt",
                    name="current_question_index",
                    field=models.IntegerField(default=1),
                ),
                migrations.AddField(
                    model_name="attempt",
                    name="client_type",
                    field=models.CharField(blank=True, default="web", max_length=50),
                ),
                migrations.AddField(
                    model_name="attempt",
                    name="webrtc_signaling",
                    field=models.JSONField(blank=True, default=dict),
                ),
            ],
            database_operations=[
                migrations.RunPython(add_columns_if_missing, reverse_code=migrations.RunPython.noop),
            ],
        ),
    ]
