"""Views for Product catalog & Purchase Order management."""

from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from common.audit import log_audit_event
from common.permissions import IsManagerOrAdmin
from procurement.models import Product, PurchaseOrder, PurchaseOrderItem
from procurement.serializers import (
    ProductSerializer,
    PurchaseOrderSerializer,
    PurchaseOrderStatusUpdateSerializer,
)


def score_purchase_order_with_ml(po: PurchaseOrder) -> dict | None:
    """Run live ML risk & delay prediction for a PurchaseOrder and persist PredictionRecord."""
    try:
        from predictions.services import run_and_store_order_prediction

        return run_and_store_order_prediction(po)
    except Exception:
        return None


class ProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    filterset_fields = ["category", "criticality"]
    search_fields = ["sku", "name", "category"]
    ordering_fields = ["name", "unit_cost", "created_at"]


class PurchaseOrderViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = PurchaseOrder.objects.select_related("supplier", "product").prefetch_related("items__product").all()
    serializer_class = PurchaseOrderSerializer
    filterset_fields = ["status", "risk_category", "shipping_method", "priority", "supplier"]
    search_fields = ["po_number", "supplier__company_name", "product__name", "destination"]
    ordering_fields = [
        "order_date",
        "expected_delivery",
        "order_value",
        "disruption_probability",
        "predicted_delay_days",
        "created_at",
    ]

    def perform_create(self, serializer):
        origin = serializer.validated_data.get("origin") or serializer.validated_data["supplier"].location
        po = serializer.save(created_by=self.request.user, origin=origin)
        PurchaseOrderItem.objects.create(
            purchase_order=po,
            product=po.product,
            quantity=po.quantity,
            unit_price=po.product.unit_cost,
        )
        score_purchase_order_with_ml(po)
        log_audit_event(
            user=self.request.user,
            action="create",
            entity_type="PurchaseOrder",
            entity_id=po.id,
            details={"po_number": po.po_number, "status": po.status},
            request=self.request,
        )

    def perform_update(self, serializer):
        po = serializer.save()
        score_purchase_order_with_ml(po)
        log_audit_event(
            user=self.request.user,
            action="update",
            entity_type="PurchaseOrder",
            entity_id=po.id,
            details={"po_number": po.po_number, "status": po.status},
            request=self.request,
        )

    def perform_destroy(self, instance):
        poid = instance.id
        num = instance.po_number
        instance.delete()
        log_audit_event(
            user=self.request.user,
            action="delete",
            entity_type="PurchaseOrder",
            entity_id=poid,
            details={"po_number": num},
            request=self.request,
        )

    @action(detail=True, methods=["post"], url_path="status")
    def transition_status(self, request, pk=None):
        po = self.get_object()
        serializer = PurchaseOrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        next_status = serializer.validated_data["status"]
        po.validate_status_transition(next_status)

        old_status = po.status
        po.status = next_status
        if next_status == PurchaseOrder.STATUS_DELIVERED and not po.actual_delivery:
            po.actual_delivery = serializer.validated_data.get("actual_delivery") or timezone.now().date()
        elif serializer.validated_data.get("actual_delivery"):
            po.actual_delivery = serializer.validated_data["actual_delivery"]
        if serializer.validated_data.get("notes"):
            po.notes = serializer.validated_data["notes"]
        po.save()

        log_audit_event(
            user=request.user,
            action="status_change",
            entity_type="PurchaseOrder",
            entity_id=po.id,
            details={"from": old_status, "to": next_status},
            request=request,
        )
        return Response(PurchaseOrderSerializer(po).data, status=status.HTTP_200_OK)
