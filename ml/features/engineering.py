"""Feature engineering utilities shared identically between training and inference."""

from __future__ import annotations

import numpy as np
import pandas as pd

NUMERIC_BASE_FEATURES = [
    "supplier_on_time_rate",
    "supplier_avg_delay_days",
    "lead_time_variation",
    "historical_delay_frequency",
    "supplier_fulfillment_rate",
    "historical_disruptions_count",
    "order_quantity",
    "order_value",
    "distance_km",
    "planned_lead_time_days",
    "seasonal_demand_index",
    "inventory_availability_ratio",
]

CATEGORICAL_FEATURES = [
    "transport_mode",
    "priority_level",
]

ENGINEERED_NUMERIC_FEATURES = [
    "log_order_value",
    "log_order_quantity",
    "distance_per_lead_day",
    "reliability_deficit",
    "stock_pressure_index",
    "month_sin",
    "month_cos",
]

ALL_MODEL_NUMERIC_FEATURES = NUMERIC_BASE_FEATURES + ENGINEERED_NUMERIC_FEATURES
ALL_MODEL_FEATURES = ALL_MODEL_NUMERIC_FEATURES + CATEGORICAL_FEATURES

ANOMALY_FEATURES = [
    "supplier_on_time_rate",
    "supplier_avg_delay_days",
    "lead_time_variation",
    "historical_delay_frequency",
    "supplier_fulfillment_rate",
    "historical_disruptions_count",
    "planned_lead_time_days",
]


def engineer_supply_chain_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Create domain-grounded features without data leakage.
    Handles missing inputs cleanly so inference on partial records works reliably.
    """
    out = df.copy()

    # Coerce numeric columns safely
    defaults = {
        "supplier_on_time_rate": 0.85,
        "supplier_avg_delay_days": 1.5,
        "lead_time_variation": 2.0,
        "historical_delay_frequency": 0.15,
        "supplier_fulfillment_rate": 0.94,
        "historical_disruptions_count": 1,
        "order_quantity": 250,
        "order_value": 15000.0,
        "distance_km": 2500.0,
        "planned_lead_time_days": 14,
        "seasonal_demand_index": 1.0,
        "inventory_availability_ratio": 1.2,
        "order_month": 6,
    }
    for col, fallback in defaults.items():
        if col not in out.columns:
            out[col] = fallback
        out[col] = pd.to_numeric(out[col], errors="coerce")

    for col, fallback in [("transport_mode", "road"), ("priority_level", "normal")]:
        if col not in out.columns:
            out[col] = fallback
        out[col] = out[col].fillna(fallback).astype(str).str.lower()

    qty = out["order_quantity"].fillna(defaults["order_quantity"]).clip(lower=1)
    val = out["order_value"].fillna(defaults["order_value"]).clip(lower=1.0)
    dist = out["distance_km"].fillna(defaults["distance_km"]).clip(lower=1.0)
    lead = out["planned_lead_time_days"].fillna(defaults["planned_lead_time_days"]).clip(lower=1.0)
    on_time = out["supplier_on_time_rate"].fillna(defaults["supplier_on_time_rate"]).clip(0.0, 1.0)
    inv_ratio = out["inventory_availability_ratio"].fillna(defaults["inventory_availability_ratio"]).clip(lower=0.05)
    seasonal = out["seasonal_demand_index"].fillna(defaults["seasonal_demand_index"]).clip(lower=0.1)
    month = out["order_month"].fillna(6).clip(1, 12)

    out["log_order_value"] = np.log1p(val)
    out["log_order_quantity"] = np.log1p(qty)
    out["distance_per_lead_day"] = dist / lead
    out["reliability_deficit"] = 1.0 - on_time
    out["stock_pressure_index"] = seasonal / inv_ratio
    out["month_sin"] = np.sin(2.0 * np.pi * month / 12.0)
    out["month_cos"] = np.cos(2.0 * np.pi * month / 12.0)

    return out
