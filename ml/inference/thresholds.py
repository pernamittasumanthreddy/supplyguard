"""Documented classification & reliability threshold constants."""

DISRUPTION_RISK_THRESHOLDS = {
    "low_max": 0.30,
    "medium_max": 0.65,
    "description": "Low < 0.30, Medium 0.30-0.649, High >= 0.65",
}

RELIABILITY_TIER_THRESHOLDS = {
    "low_risk_min": 78.0,
    "medium_risk_min": 58.0,
}


def reliability_to_risk_tier(score: float) -> str:
    if score >= RELIABILITY_TIER_THRESHOLDS["low_risk_min"]:
        return "low"
    if score >= RELIABILITY_TIER_THRESHOLDS["medium_risk_min"]:
        return "medium"
    return "high"
