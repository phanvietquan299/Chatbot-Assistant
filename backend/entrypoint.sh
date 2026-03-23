#!/bin/sh
set -e

echo "👉 Running migrations..."
python manage.py migrate --noinput

echo "👉 Collect static..."
python manage.py collectstatic --noinput

# echo "👉 Loading seed data..."
# python manage.py load_fixture || echo "⚠️ Seed data already loaded or failed"

echo "👉 Running seed..."
python manage.py seed_data || echo "⚠️ Seed data already loaded or failed"

echo "🚀 Starting server... with reload"
exec gunicorn core.wsgi:application --bind 0.0.0.0:8000 --reload