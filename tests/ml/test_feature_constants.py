"""Tests for ML feature constants and threshold helpers."""

from ml.features.constants import FEATURE_DIRECTION_METADATA
from ml.inference.thresholds import DISRUPTION_RISK_THRESHOLDS, reliability_to_risk_tier


def test_thresholds_and_feature_metadata():
    assert DISRUPTION_RISK_THRESHOLDS["low_max"] < DISRUPTION_RISK_THRESHOLDS["medium_max"]
    assert reliability_to_risk_tier(85.0) == "low"
    assert reliability_to_risk_tier(65.0) == "medium"
    assert reliability_to_risk_tier(45.0) == "high"
    assert "supplier_on_time_rate" in FEATURE_DIRECTION_METADATA
