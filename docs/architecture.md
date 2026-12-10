# SupplyGuard System Architecture

SupplyGuard follows a decoupled three-tier architecture with an embedded local Machine Learning inference layer:

```
[ React 18 + TypeScript + Vite ]  (Industrial Intelligence UI)
              │ HTTPS / JWT Bearer REST
              ▼
[ Django 6 + DRF API Layer ]      (accounts, suppliers, procurement, shipments,
              │                    inventory, predictions, analytics, reports)
              ├──► [ PostgreSQL 16 ] (Normalized relational schema + AuditLog)
              └──► [ Local ML Inference (ml/inference/predictor.py) ]
                       ▲
                       │ Joblib artifacts + manifest
                   [ ml/training/train_models.py ]
```

## Design System: Industrial Intelligence
- **Control Room & Landing Palette:** `#101916` primary dark, `#19241F` secondary dark surface, `#E6A34A` amber risk/action accent, `#D65C54` high-risk alert red, `#89967A` muted olive.
- **Procurement & Supplier Pages:** `#F3F2EC` warm stone workspace background, `#FFFFFF` structured panels, `#244A3B` deep forest, `#252B27` ink.
- **Typography:** `Manrope` display headings, `Inter` body text, `tabular-nums` for all quantitative telemetry.
