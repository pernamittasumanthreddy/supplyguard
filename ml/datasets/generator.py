"""
Synthetic benchmark dataset generator for SupplyGuard ML training & evaluation.

NOTE: All generated records are explicitly marked with `data_source="synthetic_benchmark_v1"`
so synthetic training data is never represented as genuine real-world enterprise data.
"""

from __future__ import annotations

import json
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

TRANSPORT_MODES = ["sea", "air", "road", "rail"]
PRIORITIES = ["low", "normal", "high", "critical"]
CATEGORIES = ["Semiconductors", "Steel & Alloys", "Polymers", "Packaging", "Precision Parts", "Electronics"]


def generate_synthetic_supply_chain_dataset(
    n_records: int = 4500,
    seed: int = 42,
    output_csv: Path | None = None,
) -> pd.DataFrame:
    """
    Generate a time-ordered synthetic supply chain orders dataset with realistic
    correlations, seasonal spikes, missing values (~2% controlled missingness for
    imputation testing), and non-linear disruption/delay mechanics.
    """
    rng = np.random.default_rng(seed)

    # Generate 60 synthetic supplier profiles with latent reliability traits
    n_suppliers = 60
    supplier_ids = [f"SYN-SUP-{i:03d}" for i in range(1, n_suppliers + 1)]
    supplier_base_reliability = rng.beta(a=4.5, b=1.8, size=n_suppliers)  # skewed realistic reliability
    supplier_categories = rng.choice(CATEGORIES, size=n_suppliers)
    supplier_base_lead = rng.integers(5, 42, size=n_suppliers)

    start_date = date(2023, 1, 1)
    # Time-ordered dates across ~36 months so time-aware splits work naturally
    day_offsets = np.sort(rng.integers(0, 1080, size=n_records))
    order_dates = [start_date + timedelta(days=int(d)) for d in day_offsets]
    order_months = np.array([d.month for d in order_dates])

    sup_idx = rng.integers(0, n_suppliers, size=n_records)
    sup_rel = supplier_base_reliability[sup_idx]

    # Supplier historical metrics with temporal drift
    time_factor = day_offsets / 1080.0
    drift = rng.normal(0.0, 0.04, size=n_records)
    supplier_on_time_rate = np.clip(sup_rel + drift - 0.03 * (1 - sup_rel) * time_factor, 0.35, 0.995)
    historical_delay_frequency = np.clip(1.0 - supplier_on_time_rate + rng.normal(0, 0.03, n_records), 0.01, 0.70)
    supplier_avg_delay_days = np.clip(
        (1.0 - supplier_on_time_rate) * 14.0 + rng.exponential(1.1, n_records),
        0.0,
        24.0,
    )
    lead_time_variation = np.clip(
        (1.0 - supplier_on_time_rate) * 9.5 + rng.gamma(shape=1.6, scale=1.0, size=n_records),
        0.3,
        18.0,
    )
    supplier_fulfillment_rate = np.clip(0.75 + 0.24 * supplier_on_time_rate + rng.normal(0, 0.025, n_records), 0.55, 1.0)
    historical_disruptions_count = rng.poisson(lam=np.maximum(0.2, (1.0 - supplier_on_time_rate) * 8.0))

    transport_mode = rng.choice(TRANSPORT_MODES, size=n_records, p=[0.42, 0.14, 0.30, 0.14])
    priority_level = rng.choice(PRIORITIES, size=n_records, p=[0.18, 0.48, 0.24, 0.10])

    # Distance depends on transport mode
    distance_km = np.where(
        transport_mode == "sea",
        rng.uniform(3500, 18000, n_records),
        np.where(
            transport_mode == "air",
            rng.uniform(1200, 12500, n_records),
            np.where(
                transport_mode == "rail",
                rng.uniform(400, 4200, n_records),
                rng.uniform(80, 2400, n_records),
            ),
        ),
    )

    order_quantity = rng.integers(25, 5000, size=n_records)
    unit_price = rng.uniform(12.0, 420.0, size=n_records)
    order_value = np.round(order_quantity * unit_price, 2)

    # Seasonal demand peaks in Q4 (Oct-Dec) and spring restock (Mar-Apr)
    seasonal_base = 1.0 + 0.22 * np.isin(order_months, [10, 11, 12]) + 0.10 * np.isin(order_months, [3, 4])
    seasonal_demand_index = np.clip(seasonal_base + rng.normal(0, 0.08, n_records), 0.72, 1.55)
    inventory_availability_ratio = np.clip(rng.normal(1.25, 0.42, n_records) - 0.18 * (seasonal_demand_index - 1.0), 0.15, 3.0)

    mode_speed_factor = np.where(
        transport_mode == "air", 4.0, np.where(transport_mode == "sea", 32.0, np.where(transport_mode == "rail", 14.0, 6.0))
    )
    planned_lead_time_days = np.clip(
        np.round(supplier_base_lead[sup_idx] * 0.4 + distance_km / 650.0 + mode_speed_factor * 0.35),
        2,
        65,
    ).astype(int)

    # Underlying structural delay & disruption score
    mode_risk = np.where(transport_mode == "sea", 0.55, np.where(transport_mode == "road", 0.22, np.where(transport_mode == "rail", 0.28, -0.15)))
    priority_relief = np.where(priority_level == "critical", -0.30, np.where(priority_level == "high", -0.12, 0.08))

    latent_risk = (
        2.9 * (1.0 - supplier_on_time_rate)
        + 0.11 * supplier_avg_delay_days
        + 0.10 * lead_time_variation
        + 1.45 * historical_delay_frequency
        + 0.18 * np.minimum(historical_disruptions_count, 8)
        + 0.75 * (seasonal_demand_index - 1.0)
        + 0.55 * np.maximum(0.0, 1.0 - inventory_availability_ratio)
        + 0.35 * (distance_km / 12000.0)
        + 0.25 * (order_quantity > 3200).astype(float)
        + mode_risk
        + priority_relief
        - 1.65 * (supplier_fulfillment_rate - 0.80)
        + rng.normal(0, 0.38, n_records)
    )

    # Probability of significant disruption (>= 3 days delay or disrupted event)
    prob_disruption = 1.0 / (1.0 + np.exp(-(latent_risk - 1.85)))
    disrupted = (rng.uniform(0, 1, n_records) < prob_disruption).astype(int)

    # Delay days (0 if smoothly on time, positive if delayed)
    raw_delay = np.where(
        disrupted == 1,
        3.0 + np.maximum(0.0, latent_risk * 2.1) + rng.gamma(shape=2.0, scale=1.6, size=n_records),
        np.maximum(0.0, rng.normal(0.3, 0.9, n_records)),
    )
    delay_days = np.round(np.clip(raw_delay, 0.0, 35.0), 2)

    df = pd.DataFrame(
        {
            "record_id": [f"SYN-ORD-{i:05d}" for i in range(1, n_records + 1)],
            "data_source": "synthetic_benchmark_v1",
            "order_date": [d.isoformat() for d in order_dates],
            "order_month": order_months,
            "supplier_code": [supplier_ids[i] for i in sup_idx],
            "material_category": [supplier_categories[i] for i in sup_idx],
            "supplier_on_time_rate": np.round(supplier_on_time_rate, 4),
            "supplier_avg_delay_days": np.round(supplier_avg_delay_days, 2),
            "lead_time_variation": np.round(lead_time_variation, 2),
            "historical_delay_frequency": np.round(historical_delay_frequency, 4),
            "supplier_fulfillment_rate": np.round(supplier_fulfillment_rate, 4),
            "historical_disruptions_count": historical_disruptions_count.astype(int),
            "order_quantity": order_quantity.astype(int),
            "order_value": order_value,
            "transport_mode": transport_mode,
            "priority_level": priority_level,
            "distance_km": np.round(distance_km, 1),
            "planned_lead_time_days": planned_lead_time_days,
            "seasonal_demand_index": np.round(seasonal_demand_index, 3),
            "inventory_availability_ratio": np.round(inventory_availability_ratio, 3),
            "disrupted": disrupted,
            "delay_days": delay_days,
        }
    )

    # Introduce ~1.5% realistic missingness on non-target numerical columns so imputation pipeline is exercised
    for col in ["lead_time_variation", "inventory_availability_ratio", "distance_km"]:
        mask = rng.uniform(0, 1, n_records) < 0.015
        df.loc[mask, col] = np.nan

    if output_csv is not None:
        output_csv.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(output_csv, index=False)
        meta_path = output_csv.with_suffix(".metadata.json")
        meta = {
            "dataset_name": "supplyguard_synthetic_orders",
            "data_source": "synthetic_benchmark_v1",
            "is_synthetic": True,
            "row_count": int(len(df)),
            "disruption_rate": float(df["disrupted"].mean()),
            "mean_delay_days": float(df["delay_days"].mean()),
            "date_range": [df["order_date"].min(), df["order_date"].max()],
            "seed": seed,
        }
        meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    return df


if __name__ == "__main__":
    default_path = Path(__file__).resolve().parent / "supplyguard_synthetic_orders.csv"
    generated = generate_synthetic_supply_chain_dataset(output_csv=default_path)
    print(f"Generated {len(generated)} synthetic records -> {default_path}")
