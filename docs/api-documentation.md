# SupplyGuard REST API Documentation

Base URL: `/api/v1/`

## Authentication (`/api/v1/auth/`)
- `POST /auth/register/` — Register new user (`supply_chain_analyst` role) and return JWT access/refresh pair.
- `POST /auth/login/` — Authenticate by username or email and return JWT tokens.
- `POST /auth/refresh/` — Rotate refresh token and issue new access token.
- `POST /auth/logout/` — Blacklist refresh token and log audit event.
- `GET, PATCH /auth/profile/` — Read or update authenticated user profile.
- `POST /auth/forgot-password/` — Generate time-limited reset token.
- `POST /auth/reset-password/` — Reset password using valid token.
- `GET /auth/users/`, `PATCH /auth/users/<id>/role/` — Administrator-only RBAC management.

## Operations & Intelligence Endpoints
- `GET, POST /suppliers/`, `GET, PATCH, DELETE /suppliers/<id>/`, `POST /suppliers/<id>/evaluate/`
- `GET, POST /procurement/products/`
- `GET, POST /procurement/orders/`, `POST /procurement/orders/<id>/status/`
- `GET, POST /shipments/`, `POST /shipments/<id>/events/`
- `GET, POST /inventory/`, `POST /inventory/<id>/adjust/`
- `POST /predictions/simulate/`, `GET /predictions/models/`, `GET /predictions/records/`
- `GET, POST /predictions/alerts/`, `POST /predictions/alerts/<id>/resolve/`
- `GET /predictions/recommendations/`, `POST /predictions/recommendations/refresh/`, `POST /predictions/recommendations/<id>/status/`
- `GET /notifications/`, `POST /notifications/<id>/mark-read/`, `POST /notifications/mark-all-read/`
- `GET /analytics/overview/`, `GET /analytics/risk-matrix/`, `GET /analytics/trends/`
- `GET /reports/export/<suppliers|orders|inventory>/`
