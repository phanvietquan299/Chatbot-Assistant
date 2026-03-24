#!/bin/sh
set -e

echo "👉 Running migrations..."
python manage.py migrate --noinput

echo "👉 Collecting static files..."
python manage.py collectstatic --noinput

echo "  Initializing ChromaDB..."
python manage.py init_chroma --host ${CHROMA_HOST:-chroma} --port ${CHROMA_PORT:-8000} || echo "   ChromaDB initialization delayed (service may not be ready yet)"

echo "👉 Running seed..."
python manage.py seed_data || echo "  Seed data already loaded or failed"

echo "🚀 Starting Django server with reload..."
exec gunicorn core.wsgi:application --bind 0.0.0.0:8000 --reload