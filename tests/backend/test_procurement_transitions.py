"""Backend tests for purchase order lifecycle transitions."""

import pytest
from rest_framework.test import APIClient
from procurement.models import PurchaseOrder


@pytest.mark.django_db
def test_purchase_order_terminal_state_blocks_transition(seeded_db):
    client = APIClient()
    login = client.post("/api/v1/auth/login/", {"identifier": "manager", "password": "SupplyGuardManager!2026"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['tokens']['access']}")

    delivered_po = PurchaseOrder.objects.filter(status=PurchaseOrder.STATUS_DELIVERED).first()
    assert delivered_po is not None
    resp = client.post(f"/api/v1/procurement/orders/{delivered_po.id}/status/", {"status": "shipped"}, format="json")
    assert resp.status_code == 400
