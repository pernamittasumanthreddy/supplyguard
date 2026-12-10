"""Shipment and ShipmentEvent models."""

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from procurement.models import PurchaseOrder
from suppliers.models import Supplier


class Shipment(models.Model):
    STATUS_PREPARING = "preparing"
    STATUS_IN_TRANSIT = "in_transit"
    STATUS_CUSTOMS = "customs_clearance"
    STATUS_OUT_FOR_DELIVERY = "out_for_delivery"
    STATUS_DELAYED = "delayed"
    STATUS_DELIVERED = "delivered"

    STATUS_CHOICES = [
        (STATUS_PREPARING, "Preparing"),
        (STATUS_IN_TRANSIT, "In Transit"),
        (STATUS_CUSTOMS, "Customs Clearance"),
        (STATUS_OUT_FOR_DELIVERY, "Out for Delivery"),
        (STATUS_DELAYED, "Delayed"),
        (STATUS_DELIVERED, "Delivered"),
    ]

    MODE_CHOICES = [
        ("sea", "Ocean Freight"),
        ("air", "Air Cargo"),
        ("road", "Road Freight"),
        ("rail", "Rail Freight"),
    ]

    shipment_code = models.CharField(max_length=40, unique=True)
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.CASCADE, related_name="shipments")
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name="shipments")
    origin = models.CharField(max_length=160)
    destination = models.CharField(max_length=160)

    # Optional documented coordinates for route visualization (never fabricated GPS telemetry)
    origin_lat = models.FloatField(null=True, blank=True)
    origin_lng = models.FloatField(null=True, blank=True)
    destination_lat = models.FloatField(null=True, blank=True)
    destination_lng = models.FloatField(null=True, blank=True)

    transport_mode = models.CharField(max_length=16, choices=MODE_CHOICES, default="sea")
    carrier_name = models.CharField(max_length=120, blank=True, default="")
    tracking_reference = models.CharField(max_length=80, blank=True, default="")

    departure_date = models.DateField(null=True, blank=True)
    expected_arrival = models.DateField()
    actual_arrival = models.DateField(null=True, blank=True)
    predicted_arrival = models.DateField(null=True, blank=True)

    progress_percent = models.PositiveIntegerField(
        default=0, validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    shipment_status = models.CharField(max_length=24, choices=STATUS_CHOICES, default=STATUS_PREPARING)
    delay_days_estimated = models.FloatField(default=0.0)
    notes = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-expected_arrival", "-created_at"]
        indexes = [
            models.Index(fields=["shipment_code"]),
            models.Index(fields=["shipment_status"]),
            models.Index(fields=["expected_arrival"]),
        ]

    def __str__(self) -> str:
        return f"{self.shipment_code} ({self.origin} -> {self.destination})"


class ShipmentEvent(models.Model):
    EVENT_TYPES = [
        ("dispatched", "Dispatched"),
        ("port_departure", "Port Departure"),
        ("in_transit_checkpoint", "Transit Checkpoint"),
        ("customs_hold", "Customs Hold"),
        ("customs_cleared", "Customs Cleared"),
        ("weather_delay", "Weather / Congestion Delay"),
        ("arrived_hub", "Arrived at Distribution Hub"),
        ("delivered", "Delivered"),
    ]

    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name="events")
    event_type = models.CharField(max_length=32, choices=EVENT_TYPES)
    location = models.CharField(max_length=160)
    description = models.TextField(blank=True, default="")
    event_timestamp = models.DateTimeField()
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_shipment_events",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["event_timestamp"]
        indexes = [models.Index(fields=["shipment", "event_timestamp"])]

    def __str__(self) -> str:
        return f"{self.shipment.shipment_code} - {self.event_type} @ {self.location}"
