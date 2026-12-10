"""Schema validation for SupplyGuard training datasets."""

from __future__ import annotations

import pandas as pd

REQUIRED_DATASET_COLUMNS = {
    "record_id",
    "data_source",
    "order_date",
    "order_month",
    "supplier_code",
    "supplier_on_time_rate",
    "supplier_avg_delay_days",
    "lead_time_variation",
    "historical_delay_frequency",
    "supplier_fulfillment_rate",
    "historical_disruptions_count",
    "order_quantity",
    "order_value",
    "transport_mode",
    "priority_level",
    "distance_km",
    "planned_lead_time_days",
    "seasonal_demand_index",
    "inventory_availability_ratio",
    "disrupted",
    "delay_days",
}


def validate_dataset_schema(df: pd.DataFrame) -> list[str]:
    missing = sorted(REQUIRED_DATASET_COLUMNS - set(df.columns))
    return missing
