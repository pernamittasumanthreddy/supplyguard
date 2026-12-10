"""Evaluation utilities for classification, regression, and calibrated intervals."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
)


def evaluate_classifier(y_true: np.ndarray, y_pred: np.ndarray, y_prob: np.ndarray) -> dict[str, Any]:
    """Compute genuine classification metrics on held-out observations."""
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "confusion_matrix": {
            "tn": int(cm[0, 0]),
            "fp": int(cm[0, 1]),
            "fn": int(cm[1, 0]),
            "tp": int(cm[1, 1]),
        },
        "support": int(len(y_true)),
        "positive_rate": round(float(np.mean(y_true)), 4),
    }


def evaluate_regressor(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, Any]:
    """Compute genuine regression metrics on held-out observations."""
    rmse = math.sqrt(float(mean_squared_error(y_true, y_pred)))
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 4),
        "rmse": round(rmse, 4),
        "r2": round(float(r2_score(y_true, y_pred)), 4),
        "support": int(len(y_true)),
    }


def compute_conformal_residual_quantiles(
    y_cal: np.ndarray,
    y_cal_pred: np.ndarray,
    alpha: float = 0.20,
) -> dict[str, float]:
    """
    Compute split-conformal residual quantiles on a calibration fold so
    prediction intervals achieve empirical coverage (1 - alpha, default 80%).
    """
    residuals = y_cal - y_cal_pred
    low_q = float(np.quantile(residuals, alpha / 2.0))
    high_q = float(np.quantile(residuals, 1.0 - alpha / 2.0))
    abs_q = float(np.quantile(np.abs(residuals), 1.0 - alpha))
    return {
        "coverage_target": round(1.0 - alpha, 2),
        "lower_residual_offset": round(low_q, 3),
        "upper_residual_offset": round(high_q, 3),
        "symmetric_abs_offset": round(abs_q, 3),
    }
