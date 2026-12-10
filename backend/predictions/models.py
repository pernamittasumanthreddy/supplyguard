"""ModelVersion, PredictionRecord, RiskAlert, and Recommendation models."""

from django.db import models

from inventory.models import Inventory
from procurement.models import PurchaseOrder
from shipments.models import Shipment
from suppliers.models import Supplier


class ModelVersion(models.Model):
    version = models.CharField(max_length=48, unique=True)
    algorithm_classifier = models.CharField(max_length=64)
    algorithm_regressor = models.CharField(max_length=64)
    data_source = models.CharField(max_length=64, default="synthetic_benchmark_v1")
    trained_at = models.DateTimeField()
    classification_metrics = models.JSONField(default=dict)
    regression_metrics = models.JSONField(default=dict)
    anomaly_metadata = models.JSONField(default=dict)
    risk_thresholds = models.JSONField(default=dict)
    artifact_path = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-trained_at"]

    def __str__(self) -> str:
        return f"{self.version} ({self.algorithm_classifier} / {self.algorithm_regressor})"


class PredictionRecord(models.Model):
    purchase_order = models.ForeignKey(
        PurchaseOrder, on_delete=models.CASCADE, null=True, blank=True, related_name="predictions"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.SET_NULL, null=True, blank=True, related_name="predictions"
    )
    supplier = models.ForeignKey(
        Supplier, on_delete=models.CASCADE, null=True, blank=True, related_name="predictions"
    )
    model_version = models.CharField(max_length=48)
    disruption_probability = models.FloatField()
    risk_category = models.CharField(max_length=16, choices=Supplier.RISK_CHOICES)
    expected_delay_days = models.FloatField()
    delay_probability = models.FloatField()
    confidence_lower_days = models.FloatField(default=0.0)
    confidence_upper_days = models.FloatField(default=0.0)
    predicted_arrival_date = models.DateField(null=True, blank=True)
    contributing_factors = models.JSONField(default=list)
    is_anomaly = models.BooleanField(default=False)
    anomaly_score = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["risk_category", "-created_at"]),
            models.Index(fields=["supplier", "-created_at"]),
        ]


class RiskAlert(models.Model):
    SEVERITY_CHOICES = [
        ("low", "Low"),
        ("medium", "Medium"),
        ("high", "High"),
        ("critical", "Critical"),
    ]
    ALERT_TYPES = [
        ("disruption_risk", "High Disruption Probability"),
        ("shipment_delay", "Delayed Shipment"),
        ("supplier_decline", "Declining Supplier Reliability"),
        ("inventory_shortage", "Inventory Shortage Risk"),
        ("anomaly_detected", "Unusual Lead-Time Anomaly"),
    ]

    title = models.CharField(max_length=180)
    severity = models.CharField(max_length=16, choices=SEVERITY_CHOICES)
    alert_type = models.CharField(max_length=32, choices=ALERT_TYPES)
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE, null=True, blank=True, related_name="risk_alerts")
    purchase_order = models.ForeignKey(
        PurchaseOrder, on_delete=models.CASCADE, null=True, blank=True, related_name="risk_alerts"
    )
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, null=True, blank=True, related_name="risk_alerts")
    inventory = models.ForeignKey(Inventory, on_delete=models.CASCADE, null=True, blank=True, related_name="risk_alerts")
    probability = models.FloatField(default=0.0)
    message = models.TextField()
    is_resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["is_resolved", "-created_at"]
        indexes = [models.Index(fields=["is_resolved", "severity"])]


class Recommendation(models.Model):
    STATUS_CHOICES = [
        ("open", "Open"),
        ("acknowledged", "Acknowledged"),
        ("implemented", "Implemented"),
        ("dismissed", "Dismissed"),
    ]

    title = models.CharField(max_length=180)
    category = models.CharField(max_length=48)
    risk_level = models.CharField(max_length=16, choices=Supplier.RISK_CHOICES)
    reason = models.TextField()
    recommended_action = models.TextField()
    supporting_data = models.JSONField(default=dict)
    supplier = models.ForeignKey(
        Supplier, on_delete=models.CASCADE, null=True, blank=True, related_name="recommendations"
    )
    purchase_order = models.ForeignKey(
        PurchaseOrder, on_delete=models.CASCADE, null=True, blank=True, related_name="recommendations"
    )
    inventory = models.ForeignKey(
        Inventory, on_delete=models.CASCADE, null=True, blank=True, related_name="recommendations"
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "risk_level"])]
