"""FilterSet for PredictionRecord and RiskAlert queries."""

import django_filters

from predictions.models import PredictionRecord, RiskAlert


class PredictionRecordFilter(django_filters.FilterSet):
    class Meta:
        model = PredictionRecord
        fields = ["risk_category", "supplier", "is_anomaly", "model_version"]


class RiskAlertFilter(django_filters.FilterSet):
    class Meta:
        model = RiskAlert
        fields = ["severity", "alert_type", "is_resolved"]
