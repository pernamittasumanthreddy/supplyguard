"""Serializers for Supplier & SupplierPerformance."""

from rest_framework import serializers

from suppliers.models import Supplier, SupplierPerformance


class SupplierPerformanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupplierPerformance
        fields = [
            "id",
            "recorded_date",
            "on_time_rate",
            "avg_delay_days",
            "lead_time_variation",
            "fulfillment_rate",
            "reliability_score",
            "disruption_probability",
            "risk_category",
            "orders_completed",
            "disruptions_count",
            "notes",
        ]


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = [
            "id",
            "supplier_code",
            "company_name",
            "location",
            "country",
            "region",
            "latitude",
            "longitude",
            "material_category",
            "contact_name",
            "contact_email",
            "contact_phone",
            "average_lead_time_days",
            "on_time_delivery_rate",
            "fulfillment_rate",
            "avg_delay_days",
            "lead_time_variation",
            "cancellation_rate",
            "historical_disruptions_count",
            "reliability_score",
            "disruption_probability",
            "risk_category",
            "performance_trend",
            "is_anomaly",
            "anomaly_score",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class SupplierDetailSerializer(SupplierSerializer):
    performance_history = SupplierPerformanceSerializer(many=True, read_only=True)
    recent_orders = serializers.SerializerMethodField()
    anomaly_assessment = serializers.SerializerMethodField()
    reliability_breakdown = serializers.SerializerMethodField()

    class Meta(SupplierSerializer.Meta):
        fields = SupplierSerializer.Meta.fields + [
            "performance_history",
            "recent_orders",
            "anomaly_assessment",
            "reliability_breakdown",
        ]

    def get_recent_orders(self, obj: Supplier):
        orders = obj.purchase_orders.select_related("product").order_by("-order_date")[:8]
        return [
            {
                "id": po.id,
                "po_number": po.po_number,
                "product_name": po.product.name,
                "quantity": po.quantity,
                "order_value": float(po.order_value),
                "order_date": po.order_date.isoformat(),
                "expected_delivery": po.expected_delivery.isoformat(),
                "actual_delivery": po.actual_delivery.isoformat() if po.actual_delivery else None,
                "status": po.status,
                "disruption_probability": po.disruption_probability,
                "risk_category": po.risk_category,
            }
            for po in orders
        ]

    def get_anomaly_assessment(self, obj: Supplier):
        try:
            from ml.inference.predictor import get_predictor

            predictor = get_predictor()
            return predictor.detect_supplier_anomaly(
                {
                    "on_time_delivery_rate": obj.on_time_delivery_rate,
                    "avg_delay_days": obj.avg_delay_days,
                    "lead_time_variation": obj.lead_time_variation,
                    "historical_delay_frequency": max(0.0, 1.0 - obj.on_time_delivery_rate),
                    "fulfillment_rate": obj.fulfillment_rate,
                    "historical_disruptions_count": obj.historical_disruptions_count,
                    "average_lead_time_days": obj.average_lead_time_days,
                }
            )
        except Exception:
            return {
                "is_anomaly": obj.is_anomaly,
                "anomaly_score": obj.anomaly_score,
                "confirmed_disruption": False,
                "interpretation": "Anomaly assessment unavailable.",
            }

    def get_reliability_breakdown(self, obj: Supplier):
        try:
            from ml.inference.predictor import get_predictor

            predictor = get_predictor()
            return predictor.score_supplier_reliability(
                {
                    "on_time_delivery_rate": obj.on_time_delivery_rate,
                    "avg_delay_days": obj.avg_delay_days,
                    "lead_time_variation": obj.lead_time_variation,
                    "fulfillment_rate": obj.fulfillment_rate,
                    "cancellation_rate": obj.cancellation_rate,
                    "historical_disruptions_count": obj.historical_disruptions_count,
                }
            )
        except Exception:
            return {"reliability_score": obj.reliability_score, "risk_category": obj.risk_category}
