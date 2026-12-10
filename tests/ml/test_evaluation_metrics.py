"""Tests for evaluation metrics and conformal residual quantiles."""

import numpy as np

from ml.evaluation.metrics import compute_conformal_residual_quantiles, evaluate_classifier, evaluate_regressor
from ml.evaluation.reporting import format_classifier_summary


def test_classifier_and_regressor_metrics():
    y_true = np.array([0, 0, 1, 1])
    y_pred = np.array([0, 1, 1, 1])
    y_prob = np.array([0.1, 0.6, 0.8, 0.9])
    cls = evaluate_classifier(y_true, y_pred, y_prob)
    assert cls["support"] == 4
    assert 0.0 <= cls["roc_auc"] <= 1.0

    reg = evaluate_regressor(np.array([1.0, 2.0, 3.0]), np.array([1.2, 1.8, 3.3]))
    assert reg["mae"] >= 0.0
    assert reg["rmse"] >= reg["mae"]

    ci = compute_conformal_residual_quantiles(np.array([1.0, 2.0, 3.0, 4.0]), np.array([1.0, 1.5, 3.5, 3.0]))
    assert ci["coverage_target"] == 0.8

    summary = format_classifier_summary({"lr": {"validation_roc_auc": 0.77, "test_metrics": cls}})
    assert len(summary) == 1
