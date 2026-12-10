"""Structured model comparison reporting helpers."""

from __future__ import annotations

from typing import Any


def format_classifier_summary(candidates: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    rows = []
    for algo, payload in candidates.items():
        m = payload.get("test_metrics", {})
        rows.append(
            {
                "algorithm": algo,
                "validation_roc_auc": payload.get("validation_roc_auc"),
                "test_roc_auc": m.get("roc_auc"),
                "test_f1": m.get("f1_score"),
                "test_precision": m.get("precision"),
                "test_recall": m.get("recall"),
            }
        )
    return sorted(rows, key=lambda r: r.get("test_roc_auc") or 0.0, reverse=True)
