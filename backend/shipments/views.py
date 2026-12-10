"""Views for Shipment Monitor and manual event updates."""

from datetime import timedelta

from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from common.audit import log_audit_event
from common.permissions import IsManagerOrAdmin
from shipments.models import Shipment, ShipmentEvent
from shipments.serializers import ShipmentEventSerializer, ShipmentSerializer


class ShipmentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = Shipment.objects.select_related("purchase_order", "supplier").prefetch_related("events__recorded_by").all()
    serializer_class = ShipmentSerializer
    filterset_fields = ["shipment_status", "transport_mode", "supplier"]
    search_fields = ["shipment_code", "purchase_order__po_number", "supplier__company_name", "origin", "destination"]
    ordering_fields = ["expected_arrival", "departure_date", "progress_percent", "delay_days_estimated"]

    def perform_create(self, serializer):
        po = serializer.validated_data["purchase_order"]
        delay_est = po.predicted_delay_days or 0.0
        predicted_arrival = serializer.validated_data.get("predicted_arrival") or (
            serializer.validated_data["expected_arrival"] + timedelta(days=int(round(delay_est)))
        )
        shipment = serializer.save(
            delay_days_estimated=delay_est,
            predicted_arrival=predicted_arrival,
        )
        log_audit_event(
            user=self.request.user,
            action="create",
            entity_type="Shipment",
            entity_id=shipment.id,
            details={"shipment_code": shipment.shipment_code},
            request=self.request,
        )

    @action(detail=True, methods=["post"], url_path="events")
    def add_event(self, request, pk=None):
        shipment = self.get_object()
        serializer = ShipmentEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        event = serializer.save(shipment=shipment, recorded_by=request.user)

        # Update shipment status & progress consistently based on recorded milestone
        status_map = {
            "dispatched": (Shipment.STATUS_IN_TRANSIT, max(shipment.progress_percent, 20)),
            "port_departure": (Shipment.STATUS_IN_TRANSIT, max(shipment.progress_percent, 35)),
            "in_transit_checkpoint": (Shipment.STATUS_IN_TRANSIT, max(shipment.progress_percent, 55)),
            "customs_hold": (Shipment.STATUS_DELAYED, max(shipment.progress_percent, 65)),
            "customs_cleared": (Shipment.STATUS_OUT_FOR_DELIVERY, max(shipment.progress_percent, 80)),
            "weather_delay": (Shipment.STATUS_DELAYED, shipment.progress_percent),
            "arrived_hub": (Shipment.STATUS_OUT_FOR_DELIVERY, max(shipment.progress_percent, 90)),
            "delivered": (Shipment.STATUS_DELIVERED, 100),
        }
        if event.event_type in status_map:
            new_status, new_progress = status_map[event.event_type]
            shipment.shipment_status = new_status
            shipment.progress_percent = new_progress
            if new_status == Shipment.STATUS_DELIVERED and not shipment.actual_arrival:
                shipment.actual_arrival = event.event_timestamp.date()
            shipment.save()

        log_audit_event(
            user=request.user,
            action="update",
            entity_type="ShipmentEvent",
            entity_id=event.id,
            details={"shipment": shipment.shipment_code, "event_type": event.event_type},
            request=request,
        )
        return Response(ShipmentSerializer(shipment).data, status=status.HTTP_201_CREATED)
