"""Database and ML artifact readiness probe utilities."""

from django.conf import settings
from django.db import connection


def check_database_connection() -> bool:
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return True
    except Exception:
        return False


def check_ml_manifest_ready() -> bool:
    return (settings.ML_ARTIFACTS_DIR / "latest_manifest.json").exists()
