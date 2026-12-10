"""FilterSet for Inventory queries."""

import django_filters

from inventory.models import Inventory


class InventoryFilter(django_filters.FilterSet):
    max_quantity = django_filters.NumberFilter(field_name="current_quantity", lookup_expr="lte")

    class Meta:
        model = Inventory
        fields = ["supplier", "warehouse_location"]
