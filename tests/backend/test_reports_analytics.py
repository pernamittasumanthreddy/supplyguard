"""Backend tests for alerts, notifications, and CSV export endpoints."""

import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_notifications_mark_all_and_csv_exports(seeded_db):
    client = APIClient()
    login = client.post("/api/v1/auth/login/", {"identifier": "admin", "password": "SupplyGuardAdmin!2026"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['tokens']['access']}")

    mark = client.post("/api/v1/notifications/mark-all-read/")
    assert mark.status_code == 200

    for ds in ("suppliers", "orders", "inventory"):
        r = client.get(f"/api/v1/reports/export/{ds}/")
        assert r.status_code == 200
        assert "text/csv" in r["Content-Type"]
    bad = client.get("/api/v1/reports/export/unknown/")
    assert bad.status_code == 400
