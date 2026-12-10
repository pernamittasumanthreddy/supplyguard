"""Backend tests for inventory stockout calculations and outbound adjustments."""

import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_inventory_outbound_adjustment(seeded_db):
    client = APIClient()
    login = client.post("/api/v1/auth/login/", {"identifier": "manager", "password": "SupplyGuardManager!2026"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['tokens']['access']}")

    inv = client.get("/api/v1/inventory/").data["results"][0]
    before = inv["current_quantity"]
    adj = client.post(
        f"/api/v1/inventory/{inv['id']}/adjust/",
        {"transaction_type": "outbound", "quantity_change": 15, "reference_code": "OUT-TST"},
        format="json",
    )
    assert adj.status_code == 200
    assert adj.data["current_quantity"] == max(0, before - 15)
