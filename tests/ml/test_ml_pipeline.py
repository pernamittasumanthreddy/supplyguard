"""Tests for the SupplyGuard ML dataset, feature engineering, and inference service."""

from __future__ import annotations

from datetime import date
from pathlib import Path

import pandas as pd
import pytest

from ml.datasets.generator import generate_synthetic_supply_chain_dataset
from ml.features.engineering import ALL_MODEL_FEATURES, engineer_supply_chain_features
from ml.inference.predictor import SupplyGuardPredictor, classify_risk_level


def test_synthetic_dataset_is_explicitly_labeled():
    df = generate_synthetic_supply_chain_dataset(n_records=120, seed=7)
    assert len(df) == 120
    assert (df["data_source"] == "synthetic_benchmark_v1").all()
    assert {"disrupted", "delay_days", "order_date", "transport_mode"}.issubset(df.columns)
    assert df["order_date"].is_monotonic_increasing


def test_feature_engineering_handles_missing_and_partial_rows():
    partial = pd.DataFrame(
        [
            {
                "supplier_on_time_rate": None,
                "order_quantity": 500,
                "transport_mode": None,
                "priority_level": "HIGH",
            }
        ]
    )
    engineered = engineer_supply_chain_features(partial)
    for col in ALL_MODEL_FEATURES:
        assert col in engineered.columns
    assert engineered.loc[0, "transport_mode"] == "road"
    assert engineered.loc[0, "priority_level"] == "high"
    assert engineered.loc[0, "log_order_quantity"] > 0


def test_risk_thresholds():
    assert classify_risk_level(0.12) == "low"
    assert classify_risk_level(0.30) == "medium"
    assert classify_risk_level(0.649) == "medium"
    assert classify_risk_level(0.65) == "high"


def test_predictor_inference_and_anomaly():
    models_dir = Path(__file__).resolve().parents[2] / "ml" / "models"
    if not (models_dir / "latest_manifest.json").exists():
        pytest.skip("Trained ML artifacts not present yet.")

    predictor = SupplyGuardPredictor(models_dir=models_dir)
    high_risk_payload = {
        "supplier_on_time_rate": 0.52,
        "supplier_avg_delay_days": 9.5,
        "lead_time_variation": 7.4,
        "historical_delay_frequency": 0.48,
        "supplier_fulfillment_rate": 0.78,
        "historical_disruptions_count": 6,
        "order_quantity": 4200,
        "order_value": 240000.0,
        "transport_mode": "sea",
        "priority_level": "normal",
        "distance_km": 14500.0,
        "planned_lead_time_days": 28,
        "seasonal_demand_index": 1.42,
        "inventory_availability_ratio": 0.45,
        "order_month": 11,
    }
    res = predictor.predict_order(high_risk_payload, expected_delivery=date(2026, 12, 20))
    assert 0.0 <= res["disruption_probability"] <= 1.0
    assert res["risk_category"] in {"low", "medium", "high"}
    assert res["expected_delay_days"] >= 0.0
    assert res["confidence_interval"]["lower_days"] <= res["confidence_interval"]["upper_days"]
    assert res["predicted_arrival_date"] is not None
    assert len(res["contributing_factors"]) > 0

    low_risk_payload = {
        "supplier_on_time_rate": 0.97,
        "supplier_avg_delay_days": 0.3,
        "lead_time_variation": 0.8,
        "historical_delay_frequency": 0.03,
        "supplier_fulfillment_rate": 0.99,
        "historical_disruptions_count": 0,
        "order_quantity": 120,
        "order_value": 4500.0,
        "transport_mode": "air",
        "priority_level": "critical",
        "distance_km": 1200.0,
        "planned_lead_time_days": 5,
        "seasonal_demand_index": 0.95,
        "inventory_availability_ratio": 2.1,
        "order_month": 5,
    }
    low_res = predictor.predict_order(low_risk_payload, expected_delivery=date(2026, 12, 20))
    assert low_res["disruption_probability"] < res["disruption_probability"]

    anom = predictor.detect_supplier_anomaly(
        {
            "on_time_delivery_rate": 0.40,
            "avg_delay_days": 16.0,
            "lead_time_variation": 14.0,
            "historical_delay_frequency": 0.65,
            "fulfillment_rate": 0.68,
            "historical_disruptions_count": 9,
            "average_lead_time_days": 45,
        }
    )
    assert anom["confirmed_disruption"] is False
    assert isinstance(anom["is_anomaly"], bool)
    assert "interpretation" in anom

    rel = predictor.score_supplier_reliability(
        {
            "on_time_delivery_rate": 0.94,
            "avg_delay_days": 0.8,
            "lead_time_variation": 1.2,
            "fulfillment_rate": 0.98,
            "cancellation_rate": 0.01,
            "historical_disruptions_count": 0,
            "previous_reliability_score": 88.0,
        }
    )
    assert 0.0 <= rel["reliability_score"] <= 100.0
    assert rel["risk_category"] == "low"
