#!/bin/bash
set -e

echo "🚀 Starting TESTIFY Backend..."

# Retry database connection
echo "⏳ Waiting for database connection..."
MAX_RETRIES=10
RETRY_COUNT=0
while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if timeout 10 python manage.py check >/dev/null 2>&1; then
        echo "✅ Database is ready!"
        break
    fi
    RETRY_COUNT=$((RETRY_COUNT + 1))
    if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
        echo "⚠️  Database not ready (attempt $RETRY_COUNT/$MAX_RETRIES), waiting 5 seconds..."
        sleep 5
    else
        echo "❌ Database connection check timed out — starting server anyway"
        break
    fi
done

echo "🔄 Running database migrations..."
python manage.py migrate --noinput || echo "⚠️ Migrations skipped or failed"

echo "📦 Collecting static files..."
python manage.py collectstatic --noinput || echo "⚠️ Static collection skipped"

echo "✨ Starting Gunicorn server..."
gunicorn testify_backend.wsgi:application \
    --bind 0.0.0.0:${PORT:-8000} \
    --workers 2 \
    --timeout 120 \
    --access-logfile - \
    --error-logfile -

