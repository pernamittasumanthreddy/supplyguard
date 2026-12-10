"""FilterSet for PurchaseOrder queries."""

import django_filters

from procurement.models import PurchaseOrder


class PurchaseOrderFilter(django_filters.FilterSet):
    order_after = django_filters.DateFilter(field_name="order_date", lookup_expr="gte")
    order_before = django_filters.DateFilter(field_name="order_date", lookup_expr="lte")

    class Meta:
        model = PurchaseOrder
        fields = ["status", "risk_category", "shipping_method", "priority", "supplier"]
