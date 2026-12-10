"""Normalized User and UserProfile models with role-based access control."""

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    email = models.EmailField(unique=True)

    REQUIRED_FIELDS = ["email"]

    class Meta:
        indexes = [
            models.Index(fields=["email"]),
            models.Index(fields=["username"]),
        ]

    def __str__(self) -> str:
        return f"{self.username} ({self.email})"


class UserProfile(models.Model):
    ROLE_ADMIN = "admin"
    ROLE_MANAGER = "procurement_manager"
    ROLE_ANALYST = "supply_chain_analyst"

    ROLE_CHOICES = [
        (ROLE_ADMIN, "Administrator"),
        (ROLE_MANAGER, "Procurement Manager"),
        (ROLE_ANALYST, "Supply Chain Analyst"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=32, choices=ROLE_CHOICES, default=ROLE_ANALYST)
    department = models.CharField(max_length=100, blank=True, default="Global Supply Chain")
    organization = models.CharField(max_length=120, blank=True, default="SupplyGuard Operations")
    job_title = models.CharField(max_length=100, blank=True, default="Operations Analyst")
    phone = models.CharField(max_length=32, blank=True, default="")
    reset_token = models.CharField(max_length=128, blank=True, default="")
    reset_token_expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["role"]),
            models.Index(fields=["reset_token"]),
        ]

    def __str__(self) -> str:
        return f"{self.user.username} - {self.get_role_display()}"
