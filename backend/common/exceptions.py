"""Consistent, secure DRF exception handler."""

from __future__ import annotations

import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import status
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger("supplyguard.api")


def custom_exception_handler(exc, context):
    if isinstance(exc, DjangoValidationError):
        exc = DRFValidationError(detail=exc.message_dict if hasattr(exc, "message_dict") else exc.messages)

    response = exception_handler(exc, context)

    if response is None:
        logger.exception("Unhandled API error in %s", context.get("view"))
        return Response(
            {
                "error": "internal_server_error",
                "message": "An unexpected server error occurred. Please try again.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    payload = {
        "error": exc.__class__.__name__,
        "status_code": response.status_code,
        "detail": response.data,
    }
    response.data = payload
    return response
