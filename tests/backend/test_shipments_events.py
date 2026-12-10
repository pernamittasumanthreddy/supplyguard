"""Backend tests for shipment creation and milestone timeline."""

from datetime import date, timedelta
import pytest
from rest_framework.test import APIClient
from procurement.models import PurchaseOrder


@pytest.mark.django_db
def test_create_shipment_for_order(seeded_db):
    client = APIClient()
    login = client.post("/api/v1/auth/login/", {"identifier": "manager", "password": "SupplyGuardManager!2026"}, format="json")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['tokens']['access']}")

    po = PurchaseOrder.objects.first()
    resp = client.post(
        "/api/v1/shipments/",
        {
            "shipment_code": "SHP-API-990",
            "purchase_order": po.id,
            "supplier": po.supplier_id,
            "origin": po.origin or "Origin Hub",
            "destination": po.destination,
            "transport_mode": po.shipping_method,
            "expected_arrival": (date.today() + timedelta(days=10)).isoformat(),
        },
        format="json",
    )
    assert resp.status_code == 201
    assert resp.data["shipment_code"] == "SHP-API-990"
