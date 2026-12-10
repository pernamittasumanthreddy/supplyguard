"""Shared domain validators for coordinates, probabilities, and lead times."""

from django.core.exceptions import ValidationError


def validate_probability(value: float) -> None:
    if value < 0.0 or value > 1.0:
        raise ValidationError("Probability must be between 0.0 and 1.0.")


def validate_latitude(value: float) -> None:
    if value < -90.0 or value > 90.0:
        raise ValidationError("Latitude must be between -90.0 and 90.0.")


def validate_longitude(value: float) -> None:
    if value < -180.0 or value > 180.0:
        raise ValidationError("Longitude must be between -180.0 and 180.0.")
