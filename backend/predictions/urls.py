"""Predictions, Risk Alerts, and Recommendations routes."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from predictions.views import (
    ModelMetadataView,
    PredictionRecordViewSet,
    PredictSimulationView,
    RecommendationViewSet,
    RiskAlertViewSet,
)

router = DefaultRouter()
router.register("records", PredictionRecordViewSet, basename="prediction-record")
router.register("alerts", RiskAlertViewSet, basename="risk-alert")
router.register("recommendations", RecommendationViewSet, basename="recommendation")

urlpatterns = [
    path("simulate/", PredictSimulationView.as_view(), name="predict-simulate"),
    path("models/", ModelMetadataView.as_view(), name="model-metadata"),
    path("", include(router.urls)),
]
