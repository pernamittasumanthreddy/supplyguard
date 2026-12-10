"""
Reusable inference service for SupplyGuard ML models.

Loads Joblib-persisted artifacts from `ml/models/latest_manifest.json`
and produces:
- Disruption risk probabilities + explainable contributing factors
- Delivery delay days + calibrated confidence intervals + predicted arrival date
- Supplier reliability scores & trends
- Isolation Forest anomaly detection (kept distinct from confirmed disruptions)
"""

from __future__ import annotations

import json
import threading
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from ml.features.engineering import ALL_MODEL_FEATURES, ANOMALY_FEATURES, engineer_supply_chain_features

FEATURE_LABELS = {
    "supplier_on_time_rate": "Supplier historical on-time rate",
    "supplier_avg_delay_days": "Historical average delay",
    "lead_time_variation": "Lead-time volatility",
    "historical_delay_frequency": "Historical delay frequency",
    "supplier_fulfillment_rate": "Order fulfillment rate",
    "historical_disruptions_count": "Past disruption events",
    "order_quantity": "Order quantity",
    "order_value": "Order monetary value",
    "distance_km": "Route distance",
    "planned_lead_time_days": "Planned transit lead time",
    "seasonal_demand_index": "Seasonal demand pressure",
    "inventory_availability_ratio": "Inventory buffer ratio",
    "reliability_deficit": "Supplier reliability deficit",
    "stock_pressure_index": "Demand-to-inventory pressure",
    "distance_per_lead_day": "Transit speed requirement",
    "log_order_value": "Order value scale",
    "log_order_quantity": "Order volume scale",
}


def classify_risk_level(probability: float, thresholds: dict[str, Any] | None = None) -> str:
    low_max = (thresholds or {}).get("low_max", 0.30)
    medium_max = (thresholds or {}).get("medium_max", 0.65)
    if probability < low_max:
        return "low"
    if probability < medium_max:
        return "medium"
    return "high"


class SupplyGuardPredictor:
    """Thread-safe singleton-friendly wrapper around trained Joblib ML models."""

    def __init__(self, models_dir: Path | None = None):
        self.models_dir = models_dir or (Path(__file__).resolve().parents[1] / "models")
        self._lock = threading.Lock()
        self._loaded_version: str | None = None
        self._manifest: dict[str, Any] = {}
        self._classifier = None
        self._regressor = None
        self._anomaly_detector = None
        self._load_latest()

    def _load_latest(self) -> None:
        manifest_path = self.models_dir / "latest_manifest.json"
        if not manifest_path.exists():
            raise FileNotFoundError(
                f"ML manifest not found at {manifest_path}. Run `python -m ml.training.train_models` first."
            )
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        version = manifest["version"]
        if version == self._loaded_version and self._classifier is not None:
            return

        with self._lock:
            self._manifest = manifest
            self._classifier = joblib.load(self.models_dir / manifest["artifacts"]["disruption_classifier"])
            self._regressor = joblib.load(self.models_dir / manifest["artifacts"]["delay_regressor"])
            self._anomaly_detector = joblib.load(self.models_dir / manifest["artifacts"]["anomaly_detector"])
            self._loaded_version = version

    def reload_if_updated(self) -> None:
        manifest_path = self.models_dir / "latest_manifest.json"
        if manifest_path.exists():
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            if manifest.get("version") != self._loaded_version:
                self._load_latest()

    @property
    def manifest(self) -> dict[str, Any]:
        return self._manifest

    def _explain_factors(self, engineered_row: pd.Series, top_k: int = 4) -> list[dict[str, Any]]:
        """
        Compute transparent local risk contributors by combining global model
        feature importance with directional standardized deviation from baseline.
        """
        baselines = self._manifest.get("feature_baselines", {})
        importances = self._manifest.get("disruption_classification", {}).get("top_feature_importances", {})
        higher_is_worse = {
            "supplier_avg_delay_days",
            "lead_time_variation",
            "historical_delay_frequency",
            "historical_disruptions_count",
            "seasonal_demand_index",
            "reliability_deficit",
            "stock_pressure_index",
            "distance_per_lead_day",
            "distance_km",
        }
        higher_is_better = {
            "supplier_on_time_rate",
            "supplier_fulfillment_rate",
            "inventory_availability_ratio",
        }

        scored: list[dict[str, Any]] = []
        for feat, imp in importances.items():
            if feat not in engineered_row.index or feat not in baselines:
                continue
            val = float(engineered_row[feat])
            mean = float(baselines[feat]["mean"])
            std = float(baselines[feat]["std"]) or 1.0
            z = (val - mean) / std
            if feat in higher_is_worse:
                impact_score = imp * max(0.05, z) if z > 0 else imp * z * 0.4
                direction = "risk_increasing" if z > 0.15 else "risk_mitigating"
            elif feat in higher_is_better:
                impact_score = imp * max(0.05, -z) if z < 0 else imp * (-z) * 0.4
                direction = "risk_increasing" if z < -0.15 else "risk_mitigating"
            else:
                impact_score = imp * abs(z) * 0.5
                direction = "neutral"

            scored.append(
                {
                    "feature": feat,
                    "label": FEATURE_LABELS.get(feat, feat.replace("_", " ").title()),
                    "value": round(val, 3),
                    "baseline_mean": round(mean, 3),
                    "weight": round(float(imp), 4),
                    "direction": direction,
                    "_rank_score": abs(float(impact_score)) + float(imp),
                }
            )

        scored.sort(key=lambda item: item["_rank_score"], reverse=True)
        for item in scored:
            item.pop("_rank_score", None)
        return scored[:top_k]

    def predict_order(
        self,
        payload: dict[str, Any],
        expected_delivery: date | None = None,
    ) -> dict[str, Any]:
        """Run Model 1 (Disruption Classification) and Model 2 (Delay Regression) together."""
        self.reload_if_updated()
        raw_df = pd.DataFrame([payload])
        feat_df = engineer_supply_chain_features(raw_df)
        X = feat_df[ALL_MODEL_FEATURES]

        disruption_prob = float(np.clip(self._classifier.predict_proba(X)[0, 1], 0.0, 1.0))
        thresholds = self._manifest.get("risk_thresholds", {})
        risk_category = classify_risk_level(disruption_prob, thresholds)

        raw_delay = float(np.clip(self._regressor.predict(X)[0], 0.0, 45.0))
        interval = self._manifest.get("delay_regression", {}).get("calibrated_interval", {})
        low_offset = float(interval.get("lower_residual_offset", -1.5))
        high_offset = float(interval.get("upper_residual_offset", 2.5))
        delay_lower = round(max(0.0, raw_delay + low_offset), 2)
        delay_upper = round(max(delay_lower, raw_delay + high_offset), 2)

        predicted_arrival = None
        if expected_delivery is not None:
            predicted_arrival = (expected_delivery + timedelta(days=int(round(raw_delay)))).isoformat()

        delay_probability = float(np.clip(0.65 * disruption_prob + 0.35 * min(1.0, raw_delay / 6.0), 0.0, 1.0))
        factors = self._explain_factors(feat_df.iloc[0], top_k=5)

        return {
            "model_version": self._loaded_version,
            "predicted_at": datetime.now(timezone.utc).isoformat(),
            "disruption_probability": round(disruption_prob, 4),
            "risk_category": risk_category,
            "expected_delay_days": round(raw_delay, 2),
            "delay_probability": round(delay_probability, 4),
            "confidence_interval": {
                "coverage": interval.get("coverage_target", 0.80),
                "lower_days": delay_lower,
                "upper_days": delay_upper,
            },
            "predicted_arrival_date": predicted_arrival,
            "contributing_factors": factors,
        }

    def score_supplier_reliability(self, supplier_metrics: dict[str, Any]) -> dict[str, Any]:
        """Model 3: Compute multi-factor supplier reliability score (0-100), risk tier, and trend."""
        on_time = float(np.clip(supplier_metrics.get("on_time_delivery_rate", 0.85), 0.0, 1.0))
        avg_delay = max(0.0, float(supplier_metrics.get("avg_delay_days", 1.5)))
        lead_var = max(0.0, float(supplier_metrics.get("lead_time_variation", 2.0)))
        fulfillment = float(np.clip(supplier_metrics.get("fulfillment_rate", 0.94), 0.0, 1.0))
        cancel_rate = float(np.clip(supplier_metrics.get("cancellation_rate", 0.02), 0.0, 1.0))
        disruptions = max(0, int(supplier_metrics.get("historical_disruptions_count", 0)))
        prev_score = supplier_metrics.get("previous_reliability_score")

        score = (
            40.0 * on_time
            + 22.0 * fulfillment
            + 14.0 * max(0.0, 1.0 - avg_delay / 15.0)
            + 12.0 * max(0.0, 1.0 - lead_var / 12.0)
            + 7.0 * (1.0 - cancel_rate)
            + 5.0 * max(0.0, 1.0 - min(disruptions, 10) / 10.0)
        )
        score = round(float(np.clip(score, 0.0, 100.0)), 2)

        if score >= 78.0:
            risk_category = "low"
        elif score >= 58.0:
            risk_category = "medium"
        else:
            risk_category = "high"

        if prev_score is None:
            trend = "stable"
        else:
            delta = score - float(prev_score)
            if delta >= 2.5:
                trend = "improving"
            elif delta <= -2.5:
                trend = "deteriorating"
            else:
                trend = "stable"

        return {
            "reliability_score": score,
            "risk_category": risk_category,
            "performance_trend": trend,
            "components": {
                "on_time_contribution": round(40.0 * on_time, 2),
                "fulfillment_contribution": round(22.0 * fulfillment, 2),
                "delay_penalty": round(14.0 * (1.0 - max(0.0, 1.0 - avg_delay / 15.0)), 2),
                "volatility_penalty": round(12.0 * (1.0 - max(0.0, 1.0 - lead_var / 12.0)), 2),
            },
        }

    def detect_supplier_anomaly(self, supplier_metrics: dict[str, Any]) -> dict[str, Any]:
        """
        Model 4: Isolation Forest anomaly detection.
        Explicitly separates unusual statistical patterns from confirmed disruptions.
        """
        self.reload_if_updated()
        row = {
            "supplier_on_time_rate": float(supplier_metrics.get("on_time_delivery_rate", 0.85)),
            "supplier_avg_delay_days": float(supplier_metrics.get("avg_delay_days", 1.5)),
            "lead_time_variation": float(supplier_metrics.get("lead_time_variation", 2.0)),
            "historical_delay_frequency": float(supplier_metrics.get("historical_delay_frequency", 0.15)),
            "supplier_fulfillment_rate": float(supplier_metrics.get("fulfillment_rate", 0.94)),
            "historical_disruptions_count": int(supplier_metrics.get("historical_disruptions_count", 1)),
            "planned_lead_time_days": float(supplier_metrics.get("average_lead_time_days", 14.0)),
        }
        df_row = pd.DataFrame([row])[ANOMALY_FEATURES]
        pred = int(self._anomaly_detector.predict(df_row)[0])  # -1 anomaly, 1 normal
        decision = float(self._anomaly_detector.decision_function(df_row)[0])

        is_anomaly = pred == -1
        # Map decision score to 0..1 severity (lower decision_function -> more anomalous)
        severity = round(float(np.clip(0.5 - decision * 1.8, 0.0, 1.0)), 4)

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": round(decision, 4),
            "anomaly_severity": severity,
            "confirmed_disruption": False,
            "interpretation": (
                "Unusual supplier lead-time or reliability pattern detected; inspect operations before treating as a confirmed disruption."
                if is_anomaly
                else "Supplier metrics remain within normal historical operating distribution."
            ),
        }


_PREDICTOR_INSTANCE: SupplyGuardPredictor | None = None


def get_predictor() -> SupplyGuardPredictor:
    global _PREDICTOR_INSTANCE
    if _PREDICTOR_INSTANCE is None:
        _PREDICTOR_INSTANCE = SupplyGuardPredictor()
    return _PREDICTOR_INSTANCE
