"""CSV report export endpoints."""

import csv

from django.http import HttpResponse
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.audit import log_audit_event
from inventory.models import Inventory
from procurement.models import PurchaseOrder
from suppliers.models import Supplier


class ExportReportCSVView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, dataset: str):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="supplyguard_{dataset}_report.csv"'
        writer = csv.writer(response)

        if dataset == "suppliers":
            writer.writerow(
                [
                    "Supplier ID",
                    "Company Name",
                    "Location",
                    "Country",
                    "Category",
                    "Avg Lead Time (d)",
                    "On-Time Rate",
                    "Reliability Score",
                    "Disruption Probability",
                    "Risk Category",
                    "Anomaly Flag",
                ]
            )
            for s in Supplier.objects.all():
                writer.writerow(
                    [
                        s.supplier_code,
                        s.company_name,
                        s.location,
                        s.country,
                        s.material_category,
                        s.average_lead_time_days,
                        round(s.on_time_delivery_rate, 4),
                        s.reliability_score,
                        round(s.disruption_probability, 4),
                        s.risk_category,
                        s.is_anomaly,
                    ]
                )
        elif dataset == "orders":
            writer.writerow(
                [
                    "PO Number",
                    "Supplier",
                    "Product",
                    "Quantity",
                    "Order Value (USD)",
                    "Order Date",
                    "Expected Delivery",
                    "Actual Delivery",
                    "Shipping Method",
                    "Destination",
                    "Priority",
                    "Status",
                    "Disruption Probability",
                    "Predicted Delay (d)",
                    "Risk Category",
                ]
            )
            for po in PurchaseOrder.objects.select_related("supplier", "product").all():
                writer.writerow(
                    [
                        po.po_number,
                        po.supplier.company_name,
                        po.product.name,
                        po.quantity,
                        po.order_value,
                        po.order_date.isoformat(),
                        po.expected_delivery.isoformat(),
                        po.actual_delivery.isoformat() if po.actual_delivery else "",
                        po.shipping_method,
                        po.destination,
                        po.priority,
                        po.status,
                        round(po.disruption_probability, 4),
                        po.predicted_delay_days,
                        po.risk_category,
                    ]
                )
        elif dataset == "inventory":
            writer.writerow(
                [
                    "Material ID",
                    "SKU",
                    "Material Name",
                    "Supplier",
                    "Current Qty",
                    "Reserved Qty",
                    "Available Qty",
                    "Incoming Qty",
                    "Days of Supply",
                    "Shortage Risk",
                    "Recommended Reorder Qty",
                ]
            )
            for inv in Inventory.objects.select_related("supplier", "product").all():
                intel = inv.compute_intelligence()
                writer.writerow(
                    [
                        inv.material_id,
                        inv.sku,
                        inv.material_name,
                        inv.supplier.company_name,
                        inv.current_quantity,
                        inv.reserved_quantity,
                        intel["available_quantity"],
                        intel["incoming_quantity"],
                        intel["days_of_supply"],
                        intel["shortage_risk_level"],
                        intel["recommended_reorder_qty"],
                    ]
                )
        else:
            return Response(
                {"detail": "Unknown dataset. Supported: suppliers, orders, inventory."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        log_audit_event(
            user=request.user,
            action="export",
            entity_type="Report",
            entity_id=dataset,
            request=request,
        )
        return response
