"""
Time-aware training pipeline for SupplyGuard ML models.

Trains and evaluates:
1. Disruption Classification (LogisticRegression, RandomForestClassifier, XGBClassifier)
2. Delivery Delay Regression (RandomForestRegressor, GradientBoostingRegressor, XGBRegressor)
3. Supplier Anomaly Detection (IsolationForest)

Uses chronological train / calibration / test splits and TimeSeriesSplit CV
to prevent temporal data leakage. Saves versioned artifacts via Joblib.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import (
    GradientBoostingRegressor,
    IsolationForest,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import RandomizedSearchCV, TimeSeriesSplit
from sklearn.pipeline import Pipeline
from xgboost import XGBClassifier, XGBRegressor

from ml.datasets.generator import generate_synthetic_supply_chain_dataset
from ml.evaluation.metrics import (
    compute_conformal_residual_quantiles,
    evaluate_classifier,
    evaluate_regressor,
)
from ml.features.engineering import ALL_MODEL_FEATURES, ANOMALY_FEATURES, engineer_supply_chain_features
from ml.preprocessing.pipeline import build_anomaly_preprocessor, build_feature_preprocessor

RISK_THRESHOLDS = {
    "low_max": 0.30,
    "medium_max": 0.65,
    "description": "Low < 0.30, Medium 0.30-0.649, High >= 0.65",
}


def _extract_feature_names(preprocessor) -> list[str]:
    try:
        names = list(preprocessor.get_feature_names_out())
        return [n.replace("num__", "").replace("cat__", "") for n in names]
    except Exception:
        return list(ALL_MODEL_FEATURES)


def _extract_importances(fitted_pipeline: Pipeline, feature_names: list[str]) -> dict[str, float]:
    model = fitted_pipeline.named_steps["model"]
    if hasattr(model, "feature_importances_"):
        raw = np.asarray(model.feature_importances_, dtype=float)
    elif hasattr(model, "coef_"):
        raw = np.abs(np.asarray(model.coef_, dtype=float).ravel())
    else:
        return {}
    total = float(np.sum(raw)) or 1.0
    normalized = {name: round(float(val / total), 5) for name, val in zip(feature_names, raw)}
    return dict(sorted(normalized.items(), key=lambda kv: kv[1], reverse=True))


def train_all_models(
    dataset_path: Path | None = None,
    models_root: Path | None = None,
    version: str | None = None,
) -> dict:
    base_dir = Path(__file__).resolve().parents[1]
    dataset_path = dataset_path or (base_dir / "datasets" / "supplyguard_synthetic_orders.csv")
    models_root = models_root or (base_dir / "models")
    version = version or datetime.now(timezone.utc).strftime("v%Y%m%d_%H%M%S")

    if not dataset_path.exists():
        df = generate_synthetic_supply_chain_dataset(n_records=4500, seed=42, output_csv=dataset_path)
    else:
        df = pd.read_csv(dataset_path)

    # Sort chronologically to guarantee zero temporal leakage
    df = df.sort_values("order_date").reset_index(drop=True)
    df_feat = engineer_supply_chain_features(df)

    n = len(df_feat)
    train_end = int(n * 0.70)
    cal_end = int(n * 0.85)

    train_df = df_feat.iloc[:train_end].copy()
    cal_df = df_feat.iloc[train_end:cal_end].copy()
    test_df = df_feat.iloc[cal_end:].copy()

    X_train = train_df[ALL_MODEL_FEATURES]
    y_cls_train = train_df["disrupted"].astype(int).to_numpy()
    y_reg_train = train_df["delay_days"].astype(float).to_numpy()

    X_cal = cal_df[ALL_MODEL_FEATURES]
    y_cls_cal = cal_df["disrupted"].astype(int).to_numpy()
    y_reg_cal = cal_df["delay_days"].astype(float).to_numpy()

    X_test = test_df[ALL_MODEL_FEATURES]
    y_cls_test = test_df["disrupted"].astype(int).to_numpy()
    y_reg_test = test_df["delay_days"].astype(float).to_numpy()

    tscv = TimeSeriesSplit(n_splits=3)
    pos_count = max(1, int(np.sum(y_cls_train == 1)))
    neg_count = max(1, int(np.sum(y_cls_train == 0)))
    scale_pos_weight = round(neg_count / pos_count, 3)

    # ------------------------------------------------------------------
    # 1. DISRUPTION CLASSIFICATION MODELS
    # ------------------------------------------------------------------
    cls_candidates = {
        "logistic_regression": (
            Pipeline([("prep", build_feature_preprocessor()), ("model", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42))]),
            {"model__C": [0.1, 0.5, 1.0, 2.5, 5.0]},
        ),
        "random_forest": (
            Pipeline([("prep", build_feature_preprocessor()), ("model", RandomForestClassifier(class_weight="balanced", random_state=42, n_jobs=-1))]),
            {"model__n_estimators": [120, 200], "model__max_depth": [6, 10, 14], "model__min_samples_leaf": [2, 5]},
        ),
        "xgboost": (
            Pipeline([("prep", build_feature_preprocessor()), ("model", XGBClassifier(scale_pos_weight=scale_pos_weight, eval_metric="logloss", random_state=42, n_jobs=-1))]),
            {"model__n_estimators": [120, 200], "model__max_depth": [3, 5, 7], "model__learning_rate": [0.05, 0.1]},
        ),
    }

    cls_results = {}
    best_cls_name = None
    best_cls_auc = -1.0
    best_cls_pipeline = None

    for name, (pipe, param_grid) in cls_candidates.items():
        search = RandomizedSearchCV(
            pipe,
            param_distributions=param_grid,
            n_iter=min(4, sum(len(v) for v in param_grid.values())),
            scoring="roc_auc",
            cv=tscv,
            random_state=42,
            n_jobs=-1,
        )
        search.fit(X_train, y_cls_train)
        fitted = search.best_estimator_

        cal_prob = fitted.predict_proba(X_cal)[:, 1]
        test_prob = fitted.predict_proba(X_test)[:, 1]
        test_pred = (test_prob >= 0.50).astype(int)

        cal_metrics = evaluate_classifier(y_cls_cal, (cal_prob >= 0.50).astype(int), cal_prob)
        test_metrics = evaluate_classifier(y_cls_test, test_pred, test_prob)
        cls_results[name] = {
            "best_params": search.best_params_,
            "validation_roc_auc": cal_metrics["roc_auc"],
            "test_metrics": test_metrics,
        }
        if cal_metrics["roc_auc"] > best_cls_auc:
            best_cls_auc = cal_metrics["roc_auc"]
            best_cls_name = name
            best_cls_pipeline = fitted

    # ------------------------------------------------------------------
    # 2. DELIVERY DELAY REGRESSION MODELS
    # ------------------------------------------------------------------
    reg_candidates = {
        "random_forest_regressor": (
            Pipeline([("prep", build_feature_preprocessor()), ("model", RandomForestRegressor(random_state=42, n_jobs=-1))]),
            {"model__n_estimators": [120, 200], "model__max_depth": [6, 10, 14], "model__min_samples_leaf": [2, 5]},
        ),
        "gradient_boosting_regressor": (
            Pipeline([("prep", build_feature_preprocessor()), ("model", GradientBoostingRegressor(random_state=42))]),
            {"model__n_estimators": [120, 200], "model__max_depth": [3, 4, 5], "model__learning_rate": [0.05, 0.1]},
        ),
        "xgboost_regressor": (
            Pipeline([("prep", build_feature_preprocessor()), ("model", XGBRegressor(random_state=42, n_jobs=-1))]),
            {"model__n_estimators": [120, 200], "model__max_depth": [3, 5, 7], "model__learning_rate": [0.05, 0.1]},
        ),
    }

    reg_results = {}
    best_reg_name = None
    best_reg_rmse = float("inf")
    best_reg_pipeline = None
    best_conformal = None

    for name, (pipe, param_grid) in reg_candidates.items():
        search = RandomizedSearchCV(
            pipe,
            param_distributions=param_grid,
            n_iter=min(4, sum(len(v) for v in param_grid.values())),
            scoring="neg_root_mean_squared_error",
            cv=tscv,
            random_state=42,
            n_jobs=-1,
        )
        search.fit(X_train, y_reg_train)
        fitted = search.best_estimator_

        cal_pred = np.clip(fitted.predict(X_cal), 0.0, 45.0)
        test_pred = np.clip(fitted.predict(X_test), 0.0, 45.0)

        cal_metrics = evaluate_regressor(y_reg_cal, cal_pred)
        test_metrics = evaluate_regressor(y_reg_test, test_pred)
        conformal = compute_conformal_residual_quantiles(y_reg_cal, cal_pred, alpha=0.20)

        reg_results[name] = {
            "best_params": search.best_params_,
            "validation_rmse": cal_metrics["rmse"],
            "test_metrics": test_metrics,
            "conformal_interval": conformal,
        }
        if cal_metrics["rmse"] < best_reg_rmse:
            best_reg_rmse = cal_metrics["rmse"]
            best_reg_name = name
            best_reg_pipeline = fitted
            best_conformal = conformal

    # ------------------------------------------------------------------
    # 3. SUPPLIER ANOMALY DETECTION (Isolation Forest)
    # ------------------------------------------------------------------
    # Aggregate supplier-level behavioral snapshots from training split
    sup_train = (
        train_df.groupby("supplier_code")[ANOMALY_FEATURES]
        .mean()
        .reset_index(drop=True)
    )
    anomaly_pipeline = Pipeline(
        [
            ("prep", build_anomaly_preprocessor()),
            ("model", IsolationForest(n_estimators=180, contamination=0.08, random_state=42)),
        ]
    )
    anomaly_pipeline.fit(sup_train[ANOMALY_FEATURES])
    sup_scores = anomaly_pipeline.named_steps["model"].decision_function(
        anomaly_pipeline.named_steps["prep"].transform(sup_train[ANOMALY_FEATURES])
    )
    anomaly_meta = {
        "algorithm": "IsolationForest",
        "contamination": 0.08,
        "training_suppliers": int(len(sup_train)),
        "score_min": round(float(np.min(sup_scores)), 4),
        "score_p10": round(float(np.quantile(sup_scores, 0.10)), 4),
        "score_median": round(float(np.median(sup_scores)), 4),
        "score_max": round(float(np.max(sup_scores)), 4),
    }

    # Feature statistics from training split for local factor explanation
    cls_feat_names = _extract_feature_names(best_cls_pipeline.named_steps["prep"])
    cls_importances = _extract_importances(best_cls_pipeline, cls_feat_names)
    reg_feat_names = _extract_feature_names(best_reg_pipeline.named_steps["prep"])
    reg_importances = _extract_importances(best_reg_pipeline, reg_feat_names)

    numeric_stats = {}
    for col in train_df[ALL_MODEL_FEATURES].select_dtypes(include=[np.number]).columns:
        numeric_stats[col] = {
            "mean": round(float(train_df[col].mean()), 4),
            "std": round(float(train_df[col].std() or 1.0), 4),
        }

    # Persist artifacts
    version_dir = models_root / version
    version_dir.mkdir(parents=True, exist_ok=True)

    cls_path = version_dir / "disruption_classifier.joblib"
    reg_path = version_dir / "delay_regressor.joblib"
    anom_path = version_dir / "anomaly_detector.joblib"

    joblib.dump(best_cls_pipeline, cls_path)
    joblib.dump(best_reg_pipeline, reg_path)
    joblib.dump(anomaly_pipeline, anom_path)

    manifest = {
        "version": version,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "data_source": "synthetic_benchmark_v1",
        "split_policy": "chronological_70_15_15_with_TimeSeriesSplit_cv",
        "record_counts": {
            "total": int(n),
            "train": int(len(train_df)),
            "calibration": int(len(cal_df)),
            "test": int(len(test_df)),
        },
        "risk_thresholds": RISK_THRESHOLDS,
        "artifacts": {
            "disruption_classifier": str(cls_path.relative_to(models_root)),
            "delay_regressor": str(reg_path.relative_to(models_root)),
            "anomaly_detector": str(anom_path.relative_to(models_root)),
        },
        "disruption_classification": {
            "selected_algorithm": best_cls_name,
            "candidates": cls_results,
            "top_feature_importances": dict(list(cls_importances.items())[:10]),
        },
        "delay_regression": {
            "selected_algorithm": best_reg_name,
            "candidates": reg_results,
            "calibrated_interval": best_conformal,
            "top_feature_importances": dict(list(reg_importances.items())[:10]),
        },
        "anomaly_detection": anomaly_meta,
        "feature_baselines": numeric_stats,
    }

    (version_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    (models_root / "latest_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train SupplyGuard ML models.")
    parser.add_argument("--version", type=str, default=None)
    args = parser.parse_args()
    result = train_all_models(version=args.version)
    print(f"Trained SupplyGuard ML bundle {result['version']}")
    print("Selected classifier:", result["disruption_classification"]["selected_algorithm"])
    print("Classifier test metrics:", result["disruption_classification"]["candidates"][result["disruption_classification"]["selected_algorithm"]]["test_metrics"])
    print("Selected regressor:", result["delay_regression"]["selected_algorithm"])
    print("Regressor test metrics:", result["delay_regression"]["candidates"][result["delay_regression"]["selected_algorithm"]]["test_metrics"])
