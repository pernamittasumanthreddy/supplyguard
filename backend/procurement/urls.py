"""Procurement URL routes."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from procurement.views import ProductViewSet, PurchaseOrderViewSet

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("orders", PurchaseOrderViewSet, basename="purchase-order")

urlpatterns = [
    path("", include(router.urls)),
]
