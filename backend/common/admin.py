"""Admin registrations for SupplyGuard operational models."""

from django.contrib import admin

from accounts.models import User, UserProfile
from common.models import AuditLog
from inventory.models import Inventory, InventoryTransaction
from notifications.models import Notification
from predictions.models import ModelVersion, PredictionRecord, Recommendation, RiskAlert
from procurement.models import Product, PurchaseOrder, PurchaseOrderItem
from shipments.models import Shipment, ShipmentEvent
from suppliers.models import Supplier, SupplierPerformance

admin.site.register(User)
admin.site.register(UserProfile)
admin.site.register(AuditLog)
admin.site.register(Supplier)
admin.site.register(SupplierPerformance)
admin.site.register(Product)
admin.site.register(PurchaseOrder)
admin.site.register(PurchaseOrderItem)
admin.site.register(Shipment)
admin.site.register(ShipmentEvent)
admin.site.register(Inventory)
admin.site.register(InventoryTransaction)
admin.site.register(ModelVersion)
admin.site.register(PredictionRecord)
admin.site.register(RiskAlert)
admin.site.register(Recommendation)
admin.site.register(Notification)
