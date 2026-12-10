"""Scikit-learn preprocessing ColumnTransformer builders."""

from __future__ import annotations

from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ml.features.engineering import ALL_MODEL_NUMERIC_FEATURES, ANOMALY_FEATURES, CATEGORICAL_FEATURES


def build_feature_preprocessor() -> ColumnTransformer:
    """Build imputation + scaling + one-hot encoding pipeline for order-level models."""
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, ALL_MODEL_NUMERIC_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def build_anomaly_preprocessor() -> Pipeline:
    """Build median imputer + standard scaler for Isolation Forest supplier anomaly detection."""
    return Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )


__all__ = ["build_feature_preprocessor", "build_anomaly_preprocessor", "ANOMALY_FEATURES"]
