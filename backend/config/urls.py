"""Root URL configuration for SupplyGuard API."""

from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(_request):
    return JsonResponse({"status": "ok", "service": "supplyguard-api"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="health-check"),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/suppliers/", include("suppliers.urls")),
    path("api/v1/procurement/", include("procurement.urls")),
    path("api/v1/shipments/", include("shipments.urls")),
    path("api/v1/inventory/", include("inventory.urls")),
    path("api/v1/predictions/", include("predictions.urls")),
    path("api/v1/notifications/", include("notifications.urls")),
    path("api/v1/analytics/", include("analytics.urls")),
    path("api/v1/reports/", include("reports.urls")),
]
