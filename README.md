# SupplyGuard — Intelligent Supply Chain Disruption Prediction & Supplier Risk Intelligence Platform

**Tagline:** *"See the Risk Before the Disruption."*

SupplyGuard is a predictive logistics intelligence platform built with **React + TypeScript + Tailwind CSS**, **Django + Django REST Framework**, **PostgreSQL**, and locally trained **Scikit-learn & XGBoost** models.

---

## Core Modules

1. **Cinematic Industrial Intelligence Landing Page** (`/`): Real locally stored logistics photography, animated narrative flow, platform capabilities, and a clearly labeled demonstration operations preview.
2. **JWT & RBAC Authentication** (`/login`, `/register`, `/forgot-password`): Roles for `Administrator`, `Procurement Manager`, and `Supply Chain Analyst`.
3. **Operations Control Center** (`/app`): Live Supply Chain Health Score, Disruption Watch, Supplier Reliability Rankings, Delivery Forecast, Inventory Alerts, and Audit Operations feed.
4. **Supplier Intelligence** (`/app/suppliers`, `/app/suppliers/:id`): Search/filter/sort/paginate directory, side-by-side comparison, split-screen intelligence profile, performance timeline, and Isolation Forest anomaly inspection.
5. **Purchase Order Management** (`/app/orders`): Full CRUD with strict state-machine status validation (`draft → confirmed → processing → shipped → delivered/delayed/cancelled`) and automatic ML scoring.
6. **Shipment Monitor** (`/app/shipments`): Corridor route schematic for shipments with verified coordinates, milestone timelines, progress indicators, and manual event updates.
7. **Risk Intelligence Center** (`/app/risk`): Reliability vs. Disruption matrix, documented risk thresholds (`Low < 0.30`, `Medium 0.30–0.649`, `High ≥ 0.65`), and per-supplier drill-down with ML factor attributions.
8. **Inventory Intelligence** (`/app/inventory`): Stockout forecasting incorporating incoming PO/shipment coverage and ML-predicted delays.
9. **Local Machine Learning Engine** (`/app/predictions`): Disruption classification, delivery delay regression with calibrated 80% prediction intervals, supplier reliability scoring, and Isolation Forest anomaly detection.
10. **Recommendations, Analytics, Notifications & CSV Exports** (`/app/recommendations`, `/app/reports`, `/app/settings`).

---

## Quick Start (Local Development)

See [docs/installation.md](docs/installation.md) for full setup and Docker instructions.

```bash
# 1. Train ML models locally
python -m ml.training.train_models --version v1.0.0

# 2. Migrate & seed Django backend (set USE_SQLITE=True if PostgreSQL is not installed locally)
python backend/manage.py migrate
python backend/manage.py seed_supplyguard
python backend/manage.py runserver

# 3. Start Vite React frontend
npm --prefix frontend run dev
```

### Seeded Operator Accounts (Local Evaluation)
| Role | Username | Password |
| :--- | :--- | :--- |
| Administrator | `admin` | `SupplyGuardAdmin!2026` |
| Procurement Manager | `manager` | `SupplyGuardManager!2026` |
| Supply Chain Analyst | `analyst` | `SupplyGuardAnalyst!2026` |
