"""Views for Supplier directory, detail intelligence, and ML re-scoring."""

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from common.audit import log_audit_event
from common.permissions import IsManagerOrAdmin
from suppliers.models import Supplier
from suppliers.serializers import SupplierDetailSerializer, SupplierSerializer


def _recalculate_supplier_ml_fields(supplier: Supplier) -> Supplier:
    try:
        from ml.inference.predictor import get_predictor

        predictor = get_predictor()
        rel = predictor.score_supplier_reliability(
            {
                "on_time_delivery_rate": supplier.on_time_delivery_rate,
                "avg_delay_days": supplier.avg_delay_days,
                "lead_time_variation": supplier.lead_time_variation,
                "fulfillment_rate": supplier.fulfillment_rate,
                "cancellation_rate": supplier.cancellation_rate,
                "historical_disruptions_count": supplier.historical_disruptions_count,
                "previous_reliability_score": supplier.reliability_score,
            }
        )
        anom = predictor.detect_supplier_anomaly(
            {
                "on_time_delivery_rate": supplier.on_time_delivery_rate,
                "avg_delay_days": supplier.avg_delay_days,
                "lead_time_variation": supplier.lead_time_variation,
                "historical_delay_frequency": max(0.0, 1.0 - supplier.on_time_delivery_rate),
                "fulfillment_rate": supplier.fulfillment_rate,
                "historical_disruptions_count": supplier.historical_disruptions_count,
                "average_lead_time_days": supplier.average_lead_time_days,
            }
        )
        order_risk = predictor.predict_order(
            {
                "supplier_on_time_rate": supplier.on_time_delivery_rate,
                "supplier_avg_delay_days": supplier.avg_delay_days,
                "lead_time_variation": supplier.lead_time_variation,
                "historical_delay_frequency": max(0.0, 1.0 - supplier.on_time_delivery_rate),
                "supplier_fulfillment_rate": supplier.fulfillment_rate,
                "historical_disruptions_count": supplier.historical_disruptions_count,
                "planned_lead_time_days": supplier.average_lead_time_days,
            }
        )
        supplier.reliability_score = rel["reliability_score"]
        supplier.performance_trend = rel["performance_trend"]
        supplier.disruption_probability = order_risk["disruption_probability"]
        supplier.risk_category = order_risk["risk_category"]
        supplier.is_anomaly = anom["is_anomaly"]
        supplier.anomaly_score = anom["anomaly_score"]
        supplier.save()
    except Exception:
        pass
    return supplier


class SupplierViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = Supplier.objects.all()
    filterset_fields = ["risk_category", "material_category", "country", "status", "is_anomaly"]
    search_fields = ["supplier_code", "company_name", "location", "country", "material_category"]
    ordering_fields = [
        "company_name",
        "reliability_score",
        "disruption_probability",
        "on_time_delivery_rate",
        "average_lead_time_days",
        "created_at",
    ]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return SupplierDetailSerializer
        return SupplierSerializer

    def perform_create(self, serializer):
        supplier = serializer.save()
        _recalculate_supplier_ml_fields(supplier)
        log_audit_event(
            user=self.request.user,
            action="create",
            entity_type="Supplier",
            entity_id=supplier.id,
            details={"supplier_code": supplier.supplier_code},
            request=self.request,
        )

    def perform_update(self, serializer):
        supplier = serializer.save()
        _recalculate_supplier_ml_fields(supplier)
        log_audit_event(
            user=self.request.user,
            action="update",
            entity_type="Supplier",
            entity_id=supplier.id,
            details={"supplier_code": supplier.supplier_code},
            request=self.request,
        )

    def perform_destroy(self, instance):
        sid = instance.id
        code = instance.supplier_code
        instance.delete()
        log_audit_event(
            user=self.request.user,
            action="delete",
            entity_type="Supplier",
            entity_id=sid,
            details={"supplier_code": code},
            request=self.request,
        )

    @action(detail=True, methods=["post"])
    def evaluate(self, request, pk=None):
        supplier = self.get_object()
        _recalculate_supplier_ml_fields(supplier)
        return Response(SupplierDetailSerializer(supplier).data, status=status.HTTP_200_OK)
