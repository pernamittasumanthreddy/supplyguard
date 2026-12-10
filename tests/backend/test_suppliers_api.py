"""Backend tests for supplier filtering, search, and ML re-evaluation."""

import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_supplier_filtering_and_evaluate(seeded_db):
    client = APIClient()
    login = client.post("/api/v1/auth/login/", {"identifier": "manager", "password": "SupplyGuardManager!2026"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['tokens']['access']}")

    res = client.get("/api/v1/suppliers/?risk_category=high")
    assert res.status_code == 200
    all_res = client.get("/api/v1/suppliers/")
    first_id = all_res.data["results"][0]["id"]
    eval_res = client.post(f"/api/v1/suppliers/{first_id}/evaluate/")
    assert eval_res.status_code == 200
    assert "reliability_score" in eval_res.data
