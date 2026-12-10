"""Serializers for Predictions, RiskAlerts, Recommendations, and ModelVersions."""

from rest_framework import serializers

from predictions.models import ModelVersion, PredictionRecord, Recommendation, RiskAlert


class ModelVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModelVersion
        fields = "__all__"


class PredictionRecordSerializer(serializers.ModelSerializer):
    po_number = serializers.CharField(source="purchase_order.po_number", read_only=True)
    supplier_name = serializers.CharField(source="supplier.company_name", read_only=True)

    class Meta:
        model = PredictionRecord
        fields = "__all__"


class RiskAlertSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.company_name", read_only=True)
    po_number = serializers.CharField(source="purchase_order.po_number", read_only=True)

    class Meta:
        model = RiskAlert
        fields = "__all__"


class RecommendationSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.company_name", read_only=True)
    po_number = serializers.CharField(source="purchase_order.po_number", read_only=True)
    material_sku = serializers.CharField(source="inventory.sku", read_only=True)

    class Meta:
        model = Recommendation
        fields = "__all__"


class AdHocPredictionInputSerializer(serializers.Serializer):
    supplier_id = serializers.IntegerField(required=False)
    supplier_on_time_rate = serializers.FloatField(min_value=0.0, max_value=1.0, default=0.85)
    supplier_avg_delay_days = serializers.FloatField(min_value=0.0, default=1.5)
    lead_time_variation = serializers.FloatField(min_value=0.0, default=2.0)
    historical_delay_frequency = serializers.FloatField(min_value=0.0, max_value=1.0, default=0.15)
    supplier_fulfillment_rate = serializers.FloatField(min_value=0.0, max_value=1.0, default=0.94)
    historical_disruptions_count = serializers.IntegerField(min_value=0, default=1)
    order_quantity = serializers.IntegerField(min_value=1, default=500)
    order_value = serializers.FloatField(min_value=1.0, default=25000.0)
    transport_mode = serializers.ChoiceField(choices=["sea", "air", "road", "rail"], default="sea")
    priority_level = serializers.ChoiceField(choices=["low", "normal", "high", "critical"], default="normal")
    distance_km = serializers.FloatField(min_value=1.0, default=4500.0)
    planned_lead_time_days = serializers.IntegerField(min_value=1, default=18)
    seasonal_demand_index = serializers.FloatField(min_value=0.5, max_value=2.0, default=1.1)
    inventory_availability_ratio = serializers.FloatField(min_value=0.05, max_value=5.0, default=1.0)
    order_month = serializers.IntegerField(min_value=1, max_value=12, default=11)
    expected_delivery = serializers.DateField(required=False, allow_null=True)
