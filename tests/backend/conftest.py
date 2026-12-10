"""Pytest fixtures for SupplyGuard Django REST API tests."""

import os

os.environ.setdefault("USE_SQLITE", "True")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django

django.setup()

import pytest
from django.core.management import call_command


@pytest.fixture
def seeded_db(db):
    call_command("seed_supplyguard")
    return True

