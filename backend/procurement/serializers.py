"""Serializers for Products & Purchase Orders."""

from rest_framework import serializers

from procurement.models import Product, PurchaseOrder, PurchaseOrderItem


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "id",
            "sku",
            "name",
            "category",
            "unit_cost",
            "unit_of_measure",
            "criticality",
            "description",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)

    class Meta:
        model = PurchaseOrderItem
        fields = ["id", "product", "product_name", "product_sku", "quantity", "unit_price", "line_total"]
        read_only_fields = ["line_total"]


class PurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.company_name", read_only=True)
    supplier_code = serializers.CharField(source="supplier.supplier_code", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    items = PurchaseOrderItemSerializer(many=True, read_only=True)
    allowed_next_statuses = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = [
            "id",
            "po_number",
            "supplier",
            "supplier_name",
            "supplier_code",
            "product",
            "product_name",
            "product_sku",
            "quantity",
            "order_value",
            "order_date",
            "expected_delivery",
            "actual_delivery",
            "shipping_method",
            "origin",
            "destination",
            "distance_km",
            "priority",
            "status",
            "allowed_next_statuses",
            "disruption_probability",
            "risk_category",
            "predicted_delay_days",
            "notes",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "disruption_probability", "risk_category", "predicted_delay_days"]

    def get_allowed_next_statuses(self, obj: PurchaseOrder) -> list[str]:
        return sorted(PurchaseOrder.ALLOWED_TRANSITIONS.get(obj.status, set()))

    def validate(self, attrs):
        order_date = attrs.get("order_date", getattr(self.instance, "order_date", None))
        expected = attrs.get("expected_delivery", getattr(self.instance, "expected_delivery", None))
        if order_date and expected and expected < order_date:
            raise serializers.ValidationError({"expected_delivery": "Expected delivery date cannot precede order date."})
        if self.instance and "status" in attrs:
            self.instance.validate_status_transition(attrs["status"])
        return attrs


class PurchaseOrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=PurchaseOrder.STATUS_CHOICES)
    actual_delivery = serializers.DateField(required=False, allow_null=True)
    notes = serializers.CharField(required=False, allow_blank=True)
