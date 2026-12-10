# SupplyGuard Security Architecture

- **Authentication:** Short-lived JWT access tokens (`60m`) paired with rotating, blacklist-enabled refresh tokens (`7d`) via `djangorestframework-simplejwt`.
- **Role-Based Access Control:** Enforced across every API endpoint (`admin`, `procurement_manager`, `supply_chain_analyst`).
- **Throttling & Headers:** Scoped auth rate limiting (`20/minute`), standard anon/user throttling, CSRF trusted origins, restricted CORS, and non-DEBUG XSS/frame protections.
- **Audit Logging:** Every mutating operation, status transition, ML run, login/logout, password reset, and CSV export is persisted to `common.AuditLog`.
