"""Views for ML predictions, risk matrix, alerts, and recommendations."""

from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.audit import log_audit_event
from common.permissions import IsAnalystOrAbove, IsManagerOrAdmin
from ml.inference.predictor import get_predictor
from predictions.models import ModelVersion, PredictionRecord, Recommendation, RiskAlert
from predictions.serializers import (
    AdHocPredictionInputSerializer,
    ModelVersionSerializer,
    PredictionRecordSerializer,
    RecommendationSerializer,
    RiskAlertSerializer,
)
from predictions.services import (
    generate_recommendations_from_database,
    run_and_store_order_prediction,
    sync_active_model_version,
)
from procurement.models import PurchaseOrder
from suppliers.models import Supplier


class PredictSimulationView(APIView):
    """Run live ML scenario prediction for either an existing PO or custom parameters."""

    permission_classes = [IsAnalystOrAbove]

    def post(self, request):
        po_id = request.data.get("purchase_order_id")
        if po_id:
            po = PurchaseOrder.objects.filter(pk=po_id).select_related("supplier", "product").first()
            if not po:
                return Response({"detail": "Purchase order not found."}, status=status.HTTP_404_NOT_FOUND)
            result = run_and_store_order_prediction(po)
            log_audit_event(
                user=request.user,
                action="prediction",
                entity_type="PurchaseOrder",
                entity_id=po.id,
                details={"disruption_probability": result["disruption_probability"]},
                request=request,
            )
            return Response(result, status=status.HTTP_200_OK)

        serializer = AdHocPredictionInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = dict(serializer.validated_data)
        expected_delivery = payload.pop("expected_delivery", None)
        supplier_id = payload.pop("supplier_id", None)

        if supplier_id:
            sup = Supplier.objects.filter(pk=supplier_id).first()
            if sup:
                payload.update(
                    {
                        "supplier_on_time_rate": sup.on_time_delivery_rate,
                        "supplier_avg_delay_days": sup.avg_delay_days,
                        "lead_time_variation": sup.lead_time_variation,
                        "historical_delay_frequency": max(0.0, 1.0 - sup.on_time_delivery_rate),
                        "supplier_fulfillment_rate": sup.fulfillment_rate,
                        "historical_disruptions_count": sup.historical_disruptions_count,
                    }
                )

        predictor = get_predictor()
        result = predictor.predict_order(payload, expected_delivery=expected_delivery)
        anomaly = predictor.detect_supplier_anomaly(
            {
                "on_time_delivery_rate": payload["supplier_on_time_rate"],
                "avg_delay_days": payload["supplier_avg_delay_days"],
                "lead_time_variation": payload["lead_time_variation"],
                "historical_delay_frequency": payload["historical_delay_frequency"],
                "fulfillment_rate": payload["supplier_fulfillment_rate"],
                "historical_disruptions_count": payload["historical_disruptions_count"],
                "average_lead_time_days": payload["planned_lead_time_days"],
            }
        )
        return Response({**result, "anomaly_assessment": anomaly}, status=status.HTTP_200_OK)


class ModelMetadataView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sync_active_model_version()
        versions = ModelVersion.objects.all()
        predictor = get_predictor()
        return Response(
            {
                "active_manifest": predictor.manifest,
                "versions": ModelVersionSerializer(versions, many=True).data,
            }
        )


class PredictionRecordViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = PredictionRecord.objects.select_related("purchase_order", "supplier", "shipment").all()
    serializer_class = PredictionRecordSerializer
    filterset_fields = ["risk_category", "supplier", "is_anomaly", "model_version"]


class RiskAlertViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = RiskAlert.objects.select_related("supplier", "purchase_order", "inventory").all()
    serializer_class = RiskAlertSerializer
    filterset_fields = ["severity", "alert_type", "is_resolved"]
    search_fields = ["title", "message", "supplier__company_name"]

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        alert.is_resolved = True
        alert.resolved_at = timezone.now()
        alert.save(update_fields=["is_resolved", "resolved_at"])
        return Response(RiskAlertSerializer(alert).data)


class RecommendationViewSet(viewsets.ModelViewSet):
    permission_classes = [IsManagerOrAdmin]
    queryset = Recommendation.objects.select_related("supplier", "purchase_order", "inventory").all()
    serializer_class = RecommendationSerializer
    filterset_fields = ["status", "risk_level", "category"]
    search_fields = ["title", "reason", "recommended_action"]

    @action(detail=False, methods=["post"])
    def refresh(self, request):
        stats = generate_recommendations_from_database()
        return Response(stats, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="status")
    def update_status(self, request, pk=None):
        rec = self.get_object()
        next_status = request.data.get("status")
        valid = {choice[0] for choice in Recommendation.STATUS_CHOICES}
        if next_status not in valid:
            return Response({"detail": f"Invalid status. Choose from {sorted(valid)}."}, status=status.HTTP_400_BAD_REQUEST)
        rec.status = next_status
        rec.save(update_fields=["status", "updated_at"])
        return Response(RecommendationSerializer(rec).data)
