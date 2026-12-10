"""FilterSet for Supplier directory queries."""

import django_filters

from suppliers.models import Supplier


class SupplierFilter(django_filters.FilterSet):
    min_reliability = django_filters.NumberFilter(field_name="reliability_score", lookup_expr="gte")
    max_disruption = django_filters.NumberFilter(field_name="disruption_probability", lookup_expr="lte")

    class Meta:
        model = Supplier
        fields = ["risk_category", "material_category", "country", "status", "is_anomaly"]
