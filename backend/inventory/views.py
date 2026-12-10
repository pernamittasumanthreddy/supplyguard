"""Views for Inventory monitoring and stock adjustments."""

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from common.audit import log_audit_event
from common.permissions import IsManagerOrAdmin
from inventory.models import Inventory, InventoryTransaction
from inventory.serializers import InventorySerializer, StockAdjustmentSerializer


class InventoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = Inventory.objects.select_related("supplier", "product").prefetch_related("transactions__performed_by").all()
    serializer_class = InventorySerializer
    filterset_fields = ["supplier", "warehouse_location"]
    search_fields = ["material_id", "sku", "material_name", "supplier__company_name"]
    ordering_fields = ["material_name", "current_quantity", "reorder_level", "average_daily_demand"]

    def perform_create(self, serializer):
        inv = serializer.save()
        log_audit_event(
            user=self.request.user,
            action="create",
            entity_type="Inventory",
            entity_id=inv.id,
            details={"sku": inv.sku},
            request=self.request,
        )

    def perform_destroy(self, instance):
        iid = instance.id
        sku = instance.sku
        instance.delete()
        log_audit_event(
            user=self.request.user,
            action="delete",
            entity_type="Inventory",
            entity_id=iid,
            details={"sku": sku},
            request=self.request,
        )

    @action(detail=True, methods=["post"], url_path="adjust")
    def adjust_stock(self, request, pk=None):
        inv = self.get_object()
        serializer = StockAdjustmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        tx_type = data["transaction_type"]
        delta = data["quantity_change"]

        if tx_type == InventoryTransaction.TX_INBOUND:
            inv.current_quantity = max(0, inv.current_quantity + abs(delta))
        elif tx_type == InventoryTransaction.TX_OUTBOUND:
            inv.current_quantity = max(0, inv.current_quantity - abs(delta))
        elif tx_type == InventoryTransaction.TX_RESERVATION:
            inv.reserved_quantity = max(0, inv.reserved_quantity + delta)
        else:
            inv.current_quantity = max(0, inv.current_quantity + delta)

        inv.save()
        InventoryTransaction.objects.create(
            inventory=inv,
            transaction_type=tx_type,
            quantity_change=delta,
            reference_code=data.get("reference_code", ""),
            notes=data.get("notes", ""),
            performed_by=request.user,
        )
        log_audit_event(
            user=request.user,
            action="update",
            entity_type="Inventory",
            entity_id=inv.id,
            details={"tx_type": tx_type, "delta": delta},
            request=request,
        )
        return Response(InventorySerializer(inv).data, status=status.HTTP_200_OK)
