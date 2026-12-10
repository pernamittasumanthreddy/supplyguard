# SupplyGuard Database Design

All models are defined across normalized Django apps with relational foreign keys, unique constraints, and B-tree indexes optimized for PostgreSQL:

- **`accounts`**: `User` (custom `AbstractUser` with unique email) + `UserProfile` (`role`, `department`, `organization`, `job_title`, `reset_token`).
- **`suppliers`**: `Supplier` (unique `supplier_code`, reliability & ML risk fields, `is_anomaly`) + `SupplierPerformance` (`unique_together (supplier, recorded_date)`).
- **`procurement`**: `Product` (unique `sku`) + `PurchaseOrder` (unique `po_number`, validated state transitions, ML risk fields) + `PurchaseOrderItem`.
- **`shipments`**: `Shipment` (unique `shipment_code`, optional origin/destination coordinates, progress, predicted arrival) + `ShipmentEvent` (timestamped milestone audit log).
- **`inventory`**: `Inventory` (unique `material_id` and `sku`, reorder & minimum stock, daily demand) + `InventoryTransaction`.
- **`predictions`**: `ModelVersion`, `PredictionRecord`, `RiskAlert`, `Recommendation`.
- **`notifications`**: `Notification` (`recipient` nullable for broadcast alerts, priority, `is_read`).
- **`common`**: `AuditLog` (action, entity_type, entity_id, details JSON, IP address, timestamp).
