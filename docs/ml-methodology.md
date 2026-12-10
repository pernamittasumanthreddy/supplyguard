# Machine Learning Methodology

All ML models run locally via `ml/training/train_models.py` and `ml/inference/predictor.py` using Joblib artifacts without paid external APIs.

## Dataset & Leakage Prevention
- **Dataset:** `ml/datasets/supplyguard_synthetic_orders.csv` (4,500 chronologically ordered records explicitly labeled `data_source="synthetic_benchmark_v1"`).
- **Split Policy:** Chronological 70% Train / 15% Validation & Conformal Calibration / 15% Held-Out Test, with `TimeSeriesSplit(n_splits=3)` hyperparameter tuning.
- **Preprocessing:** `ColumnTransformer` with median imputation + standard scaling for numeric features and most-frequent imputation + `OneHotEncoder(handle_unknown="ignore")` for categorical features (`transport_mode`, `priority_level`).

## Models & Documented Thresholds
1. **Model 1 — Disruption Classification:** Evaluates Logistic Regression (`class_weight="balanced"`), Random Forest Classifier, and XGBoost Classifier. Risk tiers: `Low < 0.30`, `Medium 0.30–0.649`, `High ≥ 0.65`.
2. **Model 2 — Delivery Delay Regression:** Evaluates Random Forest Regressor, Gradient Boosting Regressor, and XGBoost Regressor, paired with split-conformal calibration residuals (`alpha=0.20`) for 80% prediction intervals.
3. **Model 3 — Supplier Reliability Scoring:** Weighted operational scoring across on-time rate, fulfillment rate, average delay, lead-time variation, cancellation rate, and historical disruptions.
4. **Model 4 — Anomaly Detection:** `IsolationForest(contamination=0.08)` identifies statistical deviations in supplier behavior without conflating anomalies with confirmed disruptions.
