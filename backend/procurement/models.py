"""Product, PurchaseOrder, and PurchaseOrderItem models with strict status transitions."""

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models

from suppliers.models import Supplier


class Product(models.Model):
    CRITICALITY_LOW = "low"
    CRITICALITY_MEDIUM = "medium"
    CRITICALITY_HIGH = "high"
    CRITICALITY_CRITICAL = "critical"
    CRITICALITY_CHOICES = [
        (CRITICALITY_LOW, "Low"),
        (CRITICALITY_MEDIUM, "Medium"),
        (CRITICALITY_HIGH, "High"),
        (CRITICALITY_CRITICAL, "Critical"),
    ]

    sku = models.CharField(max_length=48, unique=True)
    name = models.CharField(max_length=160)
    category = models.CharField(max_length=100)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0.01)])
    unit_of_measure = models.CharField(max_length=32, default="units")
    criticality = models.CharField(max_length=16, choices=CRITICALITY_CHOICES, default=CRITICALITY_MEDIUM)
    description = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["sku"]),
            models.Index(fields=["category"]),
        ]

    def __str__(self) -> str:
        return f"{self.sku} - {self.name}"


class PurchaseOrder(models.Model):
    STATUS_DRAFT = "draft"
    STATUS_CONFIRMED = "confirmed"
    STATUS_PROCESSING = "processing"
    STATUS_SHIPPED = "shipped"
    STATUS_DELIVERED = "delivered"
    STATUS_DELAYED = "delayed"
    STATUS_CANCELLED = "cancelled"

    STATUS_CHOICES = [
        (STATUS_DRAFT, "Draft"),
        (STATUS_CONFIRMED, "Confirmed"),
        (STATUS_PROCESSING, "Processing"),
        (STATUS_SHIPPED, "Shipped"),
        (STATUS_DELIVERED, "Delivered"),
        (STATUS_DELAYED, "Delayed"),
        (STATUS_CANCELLED, "Cancelled"),
    ]

    ALLOWED_TRANSITIONS = {
        STATUS_DRAFT: {STATUS_CONFIRMED, STATUS_CANCELLED},
        STATUS_CONFIRMED: {STATUS_PROCESSING, STATUS_CANCELLED},
        STATUS_PROCESSING: {STATUS_SHIPPED, STATUS_DELAYED, STATUS_CANCELLED},
        STATUS_SHIPPED: {STATUS_DELIVERED, STATUS_DELAYED},
        STATUS_DELAYED: {STATUS_SHIPPED, STATUS_DELIVERED, STATUS_CANCELLED},
        STATUS_DELIVERED: set(),
        STATUS_CANCELLED: set(),
    }

    SHIPPING_MODES = [
        ("sea", "Ocean Freight"),
        ("air", "Air Cargo"),
        ("road", "Road Freight"),
        ("rail", "Rail Freight"),
    ]

    PRIORITIES = [
        ("low", "Low"),
        ("normal", "Normal"),
        ("high", "High"),
        ("critical", "Critical"),
    ]

    po_number = models.CharField(max_length=40, unique=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name="purchase_orders")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="purchase_orders")
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    order_value = models.DecimalField(max_digits=14, decimal_places=2, validators=[MinValueValidator(0.01)])
    order_date = models.DateField()
    expected_delivery = models.DateField()
    actual_delivery = models.DateField(null=True, blank=True)

    shipping_method = models.CharField(max_length=16, choices=SHIPPING_MODES, default="sea")
    origin = models.CharField(max_length=160, blank=True, default="")
    destination = models.CharField(max_length=160)
    distance_km = models.FloatField(default=3200.0, validators=[MinValueValidator(1.0)])
    priority = models.CharField(max_length=16, choices=PRIORITIES, default="normal")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_DRAFT)

    disruption_probability = models.FloatField(default=0.0)
    risk_category = models.CharField(max_length=16, choices=Supplier.RISK_CHOICES, default=Supplier.RISK_LOW)
    predicted_delay_days = models.FloatField(default=0.0)
    notes = models.TextField(blank=True, default="")

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_orders",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-order_date", "-created_at"]
        indexes = [
            models.Index(fields=["po_number"]),
            models.Index(fields=["status", "-order_date"]),
            models.Index(fields=["risk_category"]),
            models.Index(fields=["supplier", "status"]),
        ]

    def validate_status_transition(self, next_status: str) -> None:
        if next_status == self.status:
            return
        allowed = self.ALLOWED_TRANSITIONS.get(self.status, set())
        if next_status not in allowed:
            raise ValidationError(
                f"Invalid status transition from '{self.status}' to '{next_status}'. "
                f"Allowed transitions: {sorted(allowed) if allowed else 'none (terminal state)'}."
            )

    def __str__(self) -> str:
        return f"{self.po_number} ({self.supplier.company_name})"


class PurchaseOrderItem(models.Model):
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0.01)])
    line_total = models.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        indexes = [models.Index(fields=["purchase_order", "product"])]

    def save(self, *args, **kwargs):
        self.line_total = self.quantity * self.unit_price
        super().save(*args, **kwargs)
