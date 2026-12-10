"""FilterSet for Shipment queries."""

import django_filters

from shipments.models import Shipment


class ShipmentFilter(django_filters.FilterSet):
    arrival_after = django_filters.DateFilter(field_name="expected_arrival", lookup_expr="gte")
    arrival_before = django_filters.DateFilter(field_name="expected_arrival", lookup_expr="lte")

    class Meta:
        model = Shipment
        fields = ["shipment_status", "transport_mode", "supplier"]
