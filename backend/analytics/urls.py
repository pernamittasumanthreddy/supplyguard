"""Analytics URL routes."""

from django.urls import path

from analytics.views import OverviewAnalyticsView, RiskMatrixAnalyticsView, TrendsAnalyticsView

urlpatterns = [
    path("overview/", OverviewAnalyticsView.as_view(), name="analytics-overview"),
    path("risk-matrix/", RiskMatrixAnalyticsView.as_view(), name="analytics-risk-matrix"),
    path("trends/", TrendsAnalyticsView.as_view(), name="analytics-trends"),
]
