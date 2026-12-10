"""Audit logging helper."""

from __future__ import annotations

from typing import Any

from common.models import AuditLog


def get_client_ip(request) -> str | None:
    if not request:
        return None
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def log_audit_event(
    *,
    user=None,
    action: str,
    entity_type: str,
    entity_id: str | int = "",
    details: dict[str, Any] | None = None,
    request=None,
) -> AuditLog:
    resolved_user = user if (user and getattr(user, "is_authenticated", False)) else None
    return AuditLog.objects.create(
        user=resolved_user,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        details=details or {},
        ip_address=get_client_ip(request),
    )
