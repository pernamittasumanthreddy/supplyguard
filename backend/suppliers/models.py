"""Supplier and SupplierPerformance models."""

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Supplier(models.Model):
    RISK_LOW = "low"
    RISK_MEDIUM = "medium"
    RISK_HIGH = "high"
    RISK_CHOICES = [
        (RISK_LOW, "Low Risk"),
        (RISK_MEDIUM, "Medium Risk"),
        (RISK_HIGH, "High Risk"),
    ]

    STATUS_ACTIVE = "active"
    STATUS_WATCH = "under_watch"
    STATUS_SUSPENDED = "suspended"
    STATUS_CHOICES = [
        (STATUS_ACTIVE, "Active"),
        (STATUS_WATCH, "Under Watch"),
        (STATUS_SUSPENDED, "Suspended"),
    ]

    supplier_code = models.CharField(max_length=32, unique=True)
    company_name = models.CharField(max_length=160)
    location = models.CharField(max_length=160)
    country = models.CharField(max_length=80)
    region = models.CharField(max_length=80, blank=True, default="")
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    material_category = models.CharField(max_length=100)

    contact_name = models.CharField(max_length=120, blank=True, default="")
    contact_email = models.EmailField(blank=True, default="")
    contact_phone = models.CharField(max_length=40, blank=True, default="")

    average_lead_time_days = models.PositiveIntegerField(default=14)
    on_time_delivery_rate = models.FloatField(
        default=0.88, validators=[MinValueValidator(0.0), MaxValueValidator(1.0)]
    )
    fulfillment_rate = models.FloatField(
        default=0.95, validators=[MinValueValidator(0.0), MaxValueValidator(1.0)]
    )
    avg_delay_days = models.FloatField(default=1.2, validators=[MinValueValidator(0.0)])
    lead_time_variation = models.FloatField(default=1.8, validators=[MinValueValidator(0.0)])
    cancellation_rate = models.FloatField(
        default=0.02, validators=[MinValueValidator(0.0), MaxValueValidator(1.0)]
    )
    historical_disruptions_count = models.PositiveIntegerField(default=0)

    reliability_score = models.FloatField(
        default=82.0, validators=[MinValueValidator(0.0), MaxValueValidator(100.0)]
    )
    disruption_probability = models.FloatField(
        default=0.20, validators=[MinValueValidator(0.0), MaxValueValidator(1.0)]
    )
    risk_category = models.CharField(max_length=16, choices=RISK_CHOICES, default=RISK_LOW)
    performance_trend = models.CharField(max_length=24, default="stable")

    is_anomaly = models.BooleanField(default=False)
    anomaly_score = models.FloatField(default=0.0)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    notes = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-disruption_probability", "company_name"]
        indexes = [
            models.Index(fields=["supplier_code"]),
            models.Index(fields=["risk_category"]),
            models.Index(fields=["material_category"]),
            models.Index(fields=["-reliability_score"]),
        ]

    def __str__(self) -> str:
        return f"{self.supplier_code} - {self.company_name}"


class SupplierPerformance(models.Model):
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE, related_name="performance_history")
    recorded_date = models.DateField()
    on_time_rate = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(1.0)])
    avg_delay_days = models.FloatField(default=0.0)
    lead_time_variation = models.FloatField(default=0.0)
    fulfillment_rate = models.FloatField(default=1.0)
    reliability_score = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(100.0)])
    disruption_probability = models.FloatField(default=0.15)
    risk_category = models.CharField(max_length=16, choices=Supplier.RISK_CHOICES, default=Supplier.RISK_LOW)
    orders_completed = models.PositiveIntegerField(default=0)
    disruptions_count = models.PositiveIntegerField(default=0)
    notes = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["recorded_date"]
        unique_together = [("supplier", "recorded_date")]
        indexes = [
            models.Index(fields=["supplier", "recorded_date"]),
        ]

    def __str__(self) -> str:
        return f"{self.supplier.supplier_code} @ {self.recorded_date}"
