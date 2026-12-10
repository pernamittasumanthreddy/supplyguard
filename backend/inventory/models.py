"""Inventory and InventoryTransaction models with PO/shipment-aware shortage prediction."""

from datetime import timedelta

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from procurement.models import Product, PurchaseOrder
from suppliers.models import Supplier


class Inventory(models.Model):
    material_id = models.CharField(max_length=40, unique=True)
    sku = models.CharField(max_length=48, unique=True)
    material_name = models.CharField(max_length=160)
    product = models.ForeignKey(
        Product, on_delete=models.SET_NULL, null=True, blank=True, related_name="inventory_records"
    )
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name="inventory_items")

    current_quantity = models.PositiveIntegerField(default=0)
    reserved_quantity = models.PositiveIntegerField(default=0)
    reorder_level = models.PositiveIntegerField(default=100)
    minimum_stock = models.PositiveIntegerField(default=50)
    average_daily_demand = models.FloatField(default=10.0, validators=[MinValueValidator(0.0)])
    lead_time_days = models.PositiveIntegerField(default=14)
    unit_of_measure = models.CharField(max_length=32, default="units")
    warehouse_location = models.CharField(max_length=120, default="Central Distribution Hub")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["material_name"]
        verbose_name_plural = "Inventories"
        indexes = [
            models.Index(fields=["material_id"]),
            models.Index(fields=["sku"]),
            models.Index(fields=["supplier"]),
        ]

    @property
    def available_quantity(self) -> int:
        return max(0, int(self.current_quantity) - int(self.reserved_quantity))

    def compute_intelligence(self) -> dict:
        """
        Calculate stockout risk, incoming PO/shipment coverage, and reorder needs
        using live PurchaseOrder and Shipment records.
        """
        today = timezone.now().date()
        avail = self.available_quantity
        demand = max(0.1, float(self.average_daily_demand))
        days_of_supply = round(avail / demand, 1)
        depletion_date = today + timedelta(days=int(days_of_supply))

        incoming_qty = 0
        earliest_incoming_date = None
        incoming_at_risk_qty = 0

        if self.product_id:
            active_orders = PurchaseOrder.objects.filter(
                product_id=self.product_id,
                status__in=[
                    PurchaseOrder.STATUS_CONFIRMED,
                    PurchaseOrder.STATUS_PROCESSING,
                    PurchaseOrder.STATUS_SHIPPED,
                    PurchaseOrder.STATUS_DELAYED,
                ],
            ).prefetch_related("shipments")
            for po in active_orders:
                incoming_qty += po.quantity
                shipment = po.shipments.order_by("expected_arrival").first()
                base_arrival = shipment.expected_arrival if shipment else po.expected_delivery
                est_delay = int(round(max(po.predicted_delay_days or 0.0, shipment.delay_days_estimated if shipment else 0.0)))
                est_arrival = base_arrival + timedelta(days=est_delay)
                if earliest_incoming_date is None or est_arrival < earliest_incoming_date:
                    earliest_incoming_date = est_arrival
                if po.risk_category == Supplier.RISK_HIGH or est_delay >= 3:
                    incoming_at_risk_qty += po.quantity

        # Determine if incoming stock arrives before stockout
        gap_before_restock = False
        if earliest_incoming_date and earliest_incoming_date > depletion_date:
            gap_before_restock = True

        if avail <= self.minimum_stock or days_of_supply <= max(5.0, self.lead_time_days * 0.4) or gap_before_restock:
            shortage_risk = "high"
        elif avail <= self.reorder_level or days_of_supply <= self.lead_time_days or incoming_at_risk_qty > 0:
            shortage_risk = "medium"
        else:
            shortage_risk = "low"

        target_stock = int(round(demand * (self.lead_time_days + 14)))
        net_projected = avail + incoming_qty
        recommended_reorder = max(0, target_stock - net_projected)
        if avail <= self.reorder_level and recommended_reorder == 0 and incoming_qty == 0:
            recommended_reorder = max(self.reorder_level, int(round(demand * self.lead_time_days)))

        return {
            "available_quantity": avail,
            "incoming_quantity": incoming_qty,
            "incoming_at_risk_quantity": incoming_at_risk_qty,
            "earliest_incoming_date": earliest_incoming_date.isoformat() if earliest_incoming_date else None,
            "days_of_supply": days_of_supply,
            "projected_stockout_date": depletion_date.isoformat(),
            "shortage_risk_level": shortage_risk,
            "needs_reorder": avail <= self.reorder_level or shortage_risk in {"high", "medium"},
            "recommended_reorder_qty": recommended_reorder,
            "supplier_dependency_risk": self.supplier.risk_category,
            "supplier_disruption_probability": self.supplier.disruption_probability,
        }

    def __str__(self) -> str:
        return f"{self.sku} - {self.material_name}"


class InventoryTransaction(models.Model):
    TX_INBOUND = "inbound"
    TX_OUTBOUND = "outbound"
    TX_RESERVATION = "reservation"
    TX_ADJUSTMENT = "adjustment"
    TX_CHOICES = [
        (TX_INBOUND, "Inbound Receipt"),
        (TX_OUTBOUND, "Outbound Consumption"),
        (TX_RESERVATION, "Stock Reservation"),
        (TX_ADJUSTMENT, "Manual Adjustment"),
    ]

    inventory = models.ForeignKey(Inventory, on_delete=models.CASCADE, related_name="transactions")
    transaction_type = models.CharField(max_length=24, choices=TX_CHOICES)
    quantity_change = models.IntegerField()
    reference_code = models.CharField(max_length=64, blank=True, default="")
    notes = models.CharField(max_length=255, blank=True, default="")
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["inventory", "-created_at"])]
