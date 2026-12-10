"""Boundary tests for SupplyGuardPredictor when optional inputs are omitted."""

from pathlib import Path
import pytest

from ml.inference.predictor import SupplyGuardPredictor


def test_predictor_handles_minimal_payload():
    models_dir = Path(__file__).resolve().parents[2] / "ml" / "models"
    if not (models_dir / "latest_manifest.json").exists():
        pytest.skip("Trained ML artifacts not present.")
    predictor = SupplyGuardPredictor(models_dir=models_dir)
    out = predictor.predict_order({"transport_mode": "road", "order_quantity": 50})
    assert 0.0 <= out["disruption_probability"] <= 1.0
    assert out["expected_delay_days"] >= 0.0
