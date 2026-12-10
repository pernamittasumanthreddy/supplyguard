"""Integration tests for SupplyGuard authentication, RBAC, CRUD, ML APIs, and analytics."""

from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from accounts.models import User, UserProfile
from procurement.models import Product, PurchaseOrder
from suppliers.models import Supplier


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.fixture
def seeded_db(db):
    call_command("seed_supplyguard")
    return True


def _auth_client(username: str, password: str) -> APIClient:
    client = APIClient()
    resp = client.post("/api/v1/auth/login/", {"identifier": username, "password": password}, format="json")
    assert resp.status_code == 200, resp.content
    token = resp.data["tokens"]["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.mark.django_db
def test_auth_register_login_and_password_reset(api_client):
    reg = api_client.post(
        "/api/v1/auth/register/",
        {
            "username": "new_analyst",
            "email": "new_analyst@supplyguard.io",
            "password": "StrongPassword!2026",
            "first_name": "Alex",
            "last_name": "Rivera",
        },
        format="json",
    )
    assert reg.status_code == 201
    assert reg.data["user"]["role"] == UserProfile.ROLE_ANALYST
    assert "access" in reg.data["tokens"]

    # Forgot password persists reset token on UserProfile (returned in response only when DEBUG=True)
    forgot = api_client.post("/api/v1/auth/forgot-password/", {"email": "new_analyst@supplyguard.io"}, format="json")
    assert forgot.status_code == 200
    profile = UserProfile.objects.get(user__email="new_analyst@supplyguard.io")
    reset_token = forgot.data.get("reset_token") or profile.reset_token
    assert reset_token

    reset = api_client.post(
        "/api/v1/auth/reset-password/",
        {"token": reset_token, "new_password": "UpdatedPassword!2026"},
        format="json",
    )
    assert reset.status_code == 200

    login = api_client.post(
        "/api/v1/auth/login/",
        {"identifier": "new_analyst@supplyguard.io", "password": "UpdatedPassword!2026"},
        format="json",
    )
    assert login.status_code == 200


@pytest.mark.django_db
def test_rbac_permissions_enforced(seeded_db):
    analyst = _auth_client("analyst", "SupplyGuardAnalyst!2026")
    manager = _auth_client("manager", "SupplyGuardManager!2026")
    admin = _auth_client("admin", "SupplyGuardAdmin!2026")

    # Analyst can read suppliers, but cannot create or delete
    assert analyst.get("/api/v1/suppliers/").status_code == 200
    deny_create = analyst.post(
        "/api/v1/suppliers/",
        {
            "supplier_code": "SUP-999",
            "company_name": "Denied Corp",
            "location": "Oslo",
            "country": "Norway",
            "material_category": "Steel & Alloys",
        },
        format="json",
    )
    assert deny_create.status_code == 403

    # Manager cannot manage user roles (Admin only)
    assert manager.get("/api/v1/auth/users/").status_code == 403
    assert admin.get("/api/v1/auth/users/").status_code == 200


@pytest.mark.django_db
def test_supplier_crud_and_purchase_order_transitions(seeded_db):
    manager = _auth_client("manager", "SupplyGuardManager!2026")

    # Create supplier
    sup_resp = manager.post(
        "/api/v1/suppliers/",
        {
            "supplier_code": "SUP-777",
            "company_name": "Baltic Precision Foundry",
            "location": "Gdansk Port, Poland",
            "country": "Poland",
            "region": "Europe",
            "material_category": "Steel & Alloys",
            "average_lead_time_days": 14,
            "on_time_delivery_rate": 0.92,
            "fulfillment_rate": 0.97,
            "avg_delay_days": 0.9,
            "lead_time_variation": 1.4,
        },
        format="json",
    )
    assert sup_resp.status_code == 201
    sup_id = sup_resp.data["id"]

    # Retrieve detail with ML breakdown
    detail = manager.get(f"/api/v1/suppliers/{sup_id}/")
    assert detail.status_code == 200
    assert "anomaly_assessment" in detail.data
    assert "reliability_breakdown" in detail.data

    # Create draft PO
    product = Product.objects.first()
    po_resp = manager.post(
        "/api/v1/procurement/orders/",
        {
            "po_number": "PO-TEST-9001",
            "supplier": sup_id,
            "product": product.id,
            "quantity": 100,
            "order_value": "84000.00",
            "order_date": date.today().isoformat(),
            "expected_delivery": (date.today() + timedelta(days=15)).isoformat(),
            "shipping_method": "sea",
            "destination": "Port of Savannah, USA",
            "distance_km": 7800.0,
            "priority": "high",
            "status": "draft",
        },
        format="json",
    )
    assert po_resp.status_code == 201
    po_id = po_resp.data["id"]
    assert po_resp.data["risk_category"] in {"low", "medium", "high"}

    # Invalid transition draft -> delivered should fail
    bad_transition = manager.post(
        f"/api/v1/procurement/orders/{po_id}/status/",
        {"status": "delivered"},
        format="json",
    )
    assert bad_transition.status_code == 400

    # Valid transition draft -> confirmed should pass
    good_transition = manager.post(
        f"/api/v1/procurement/orders/{po_id}/status/",
        {"status": "confirmed"},
        format="json",
    )
    assert good_transition.status_code == 200
    assert good_transition.data["status"] == "confirmed"


@pytest.mark.django_db
def test_shipments_inventory_ml_simulation_analytics_and_csv(seeded_db):
    manager = _auth_client("manager", "SupplyGuardManager!2026")

    # Shipment event update
    shipments = manager.get("/api/v1/shipments/").data["results"]
    sh_id = shipments[0]["id"]
    ev_resp = manager.post(
        f"/api/v1/shipments/{sh_id}/events/",
        {
            "event_type": "customs_cleared",
            "location": "Savannah Customs Terminal",
            "description": "Cleared inspection.",
            "event_timestamp": "2026-12-09T10:00:00Z",
        },
        format="json",
    )
    assert ev_resp.status_code == 201

    # Inventory stock adjustment
    inv_list = manager.get("/api/v1/inventory/").data["results"]
    inv_id = inv_list[0]["id"]
    adj_resp = manager.post(
        f"/api/v1/inventory/{inv_id}/adjust/",
        {"transaction_type": "inbound", "quantity_change": 50, "reference_code": "RCV-101"},
        format="json",
    )
    assert adj_resp.status_code == 200
    assert "intelligence" in adj_resp.data

    # ML Simulation endpoint
    sim_resp = manager.post(
        "/api/v1/predictions/simulate/",
        {
            "supplier_on_time_rate": 0.62,
            "supplier_avg_delay_days": 6.0,
            "lead_time_variation": 5.0,
            "historical_delay_frequency": 0.38,
            "supplier_fulfillment_rate": 0.85,
            "historical_disruptions_count": 4,
            "order_quantity": 1500,
            "order_value": 120000.0,
            "transport_mode": "sea",
            "priority_level": "high",
            "distance_km": 12000.0,
            "planned_lead_time_days": 22,
            "seasonal_demand_index": 1.35,
            "inventory_availability_ratio": 0.6,
            "order_month": 11,
        },
        format="json",
    )
    assert sim_resp.status_code == 200
    assert "disruption_probability" in sim_resp.data
    assert "confidence_interval" in sim_resp.data
    assert "contributing_factors" in sim_resp.data

    # Overview, Risk Matrix, Trends, Recommendations, Notifications, CSV Export
    assert manager.get("/api/v1/analytics/overview/").status_code == 200
    assert manager.get("/api/v1/analytics/risk-matrix/").status_code == 200
    assert manager.get("/api/v1/analytics/trends/").status_code == 200
    assert manager.get("/api/v1/predictions/models/").status_code == 200
    assert manager.post("/api/v1/predictions/recommendations/refresh/").status_code == 200
    assert manager.get("/api/v1/notifications/").status_code == 200

    csv_resp = manager.get("/api/v1/reports/export/suppliers/")
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp["Content-Type"]
