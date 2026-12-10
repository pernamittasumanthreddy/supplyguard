"""Serializers for Inventory & InventoryTransaction."""

from rest_framework import serializers

from inventory.models import Inventory, InventoryTransaction


class InventoryTransactionSerializer(serializers.ModelSerializer):
    performed_by_username = serializers.CharField(source="performed_by.username", read_only=True)

    class Meta:
        model = InventoryTransaction
        fields = [
            "id",
            "transaction_type",
            "quantity_change",
            "reference_code",
            "notes",
            "performed_by",
            "performed_by_username",
            "created_at",
        ]
        read_only_fields = ["performed_by", "created_at"]


class InventorySerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.company_name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    intelligence = serializers.SerializerMethodField()
    recent_transactions = serializers.SerializerMethodField()

    class Meta:
        model = Inventory
        fields = [
            "id",
            "material_id",
            "sku",
            "material_name",
            "product",
            "product_name",
            "supplier",
            "supplier_name",
            "current_quantity",
            "reserved_quantity",
            "reorder_level",
            "minimum_stock",
            "average_daily_demand",
            "lead_time_days",
            "unit_of_measure",
            "warehouse_location",
            "intelligence",
            "recent_transactions",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_intelligence(self, obj: Inventory):
        return obj.compute_intelligence()

    def get_recent_transactions(self, obj: Inventory):
        txs = obj.transactions.select_related("performed_by")[:6]
        return InventoryTransactionSerializer(txs, many=True).data


class StockAdjustmentSerializer(serializers.Serializer):
    transaction_type = serializers.ChoiceField(choices=InventoryTransaction.TX_CHOICES)
    quantity_change = serializers.IntegerField()
    reference_code = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    notes = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
