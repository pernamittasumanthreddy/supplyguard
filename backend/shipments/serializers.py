"""Serializers for Shipment & ShipmentEvent."""

from rest_framework import serializers

from shipments.models import Shipment, ShipmentEvent


class ShipmentEventSerializer(serializers.ModelSerializer):
    recorded_by_username = serializers.CharField(source="recorded_by.username", read_only=True)
    event_type_display = serializers.CharField(source="get_event_type_display", read_only=True)

    class Meta:
        model = ShipmentEvent
        fields = [
            "id",
            "event_type",
            "event_type_display",
            "location",
            "description",
            "event_timestamp",
            "recorded_by",
            "recorded_by_username",
            "created_at",
        ]
        read_only_fields = ["recorded_by", "created_at"]


class ShipmentSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.company_name", read_only=True)
    po_number = serializers.CharField(source="purchase_order.po_number", read_only=True)
    po_risk_category = serializers.CharField(source="purchase_order.risk_category", read_only=True)
    po_disruption_probability = serializers.FloatField(source="purchase_order.disruption_probability", read_only=True)
    events = ShipmentEventSerializer(many=True, read_only=True)
    has_coordinates = serializers.SerializerMethodField()

    class Meta:
        model = Shipment
        fields = [
            "id",
            "shipment_code",
            "purchase_order",
            "po_number",
            "po_risk_category",
            "po_disruption_probability",
            "supplier",
            "supplier_name",
            "origin",
            "destination",
            "origin_lat",
            "origin_lng",
            "destination_lat",
            "destination_lng",
            "has_coordinates",
            "transport_mode",
            "carrier_name",
            "tracking_reference",
            "departure_date",
            "expected_arrival",
            "actual_arrival",
            "predicted_arrival",
            "progress_percent",
            "shipment_status",
            "delay_days_estimated",
            "notes",
            "events",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_has_coordinates(self, obj: Shipment) -> bool:
        return all(
            v is not None
            for v in (obj.origin_lat, obj.origin_lng, obj.destination_lat, obj.destination_lng)
        )
