"""Backend tests for authentication, profile updates, and logout."""

import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_profile_update_and_logout(seeded_db):
    client = APIClient()
    login = client.post(
        "/api/v1/auth/login/",
        {"identifier": "analyst", "password": "SupplyGuardAnalyst!2026"},
        format="json",
    )
    assert login.status_code == 200
    tokens = login.data["tokens"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

    patch = client.patch("/api/v1/auth/profile/", {"department": "Maritime Risk"}, format="json")
    assert patch.status_code == 200
    assert patch.data["profile"]["department"] == "Maritime Risk"

    logout = client.post("/api/v1/auth/logout/", {"refresh": tokens["refresh"]}, format="json")
    assert logout.status_code == 200
