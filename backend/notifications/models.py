"""Notification center models."""

from django.conf import settings
from django.db import models


class Notification(models.Model):
    PRIORITY_CHOICES = [
        ("low", "Low"),
        ("medium", "Medium"),
        ("high", "High"),
        ("critical", "Critical"),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="notifications",
        help_text="Null recipient represents a broadcast operational alert visible to all operators.",
    )
    title = models.CharField(max_length=180)
    message = models.TextField()
    priority = models.CharField(max_length=16, choices=PRIORITY_CHOICES, default="medium")
    entity_type = models.CharField(max_length=48, blank=True, default="")
    entity_id = models.CharField(max_length=48, blank=True, default="")
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["is_read", "-created_at"]
        indexes = [
            models.Index(fields=["is_read", "-created_at"]),
            models.Index(fields=["priority"]),
        ]

    def __str__(self) -> str:
        return f"[{self.priority.upper()}] {self.title}"
