"""Live database-driven analytics endpoints for Overview, Risk Center, and Reporting."""

from __future__ import annotations

from collections import defaultdict
from datetime import timedelta

from django.db.models import Avg, Count, Q, Sum
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.models import AuditLog
from inventory.models import Inventory
from ml.inference.predictor import get_predictor
from predictions.models import PredictionRecord, Recommendation, RiskAlert
from procurement.models import PurchaseOrder
from shipments.models import Shipment
from suppliers.models import Supplier, SupplierPerformance


class OverviewAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        active_statuses = [
            PurchaseOrder.STATUS_CONFIRMED,
            PurchaseOrder.STATUS_PROCESSING,
            PurchaseOrder.STATUS_SHIPPED,
            PurchaseOrder.STATUS_DELAYED,
        ]

        active_suppliers_qs = Supplier.objects.exclude(status=Supplier.STATUS_SUSPENDED)
        active_suppliers_count = active_suppliers_qs.count()
        high_risk_suppliers_count = active_suppliers_qs.filter(risk_category=Supplier.RISK_HIGH).count()

        orders_in_progress_qs = PurchaseOrder.objects.filter(status__in=active_statuses)
        orders_in_progress_count = orders_in_progress_qs.count()

        shipments_qs = Shipment.objects.select_related("purchase_order", "supplier")
        delayed_shipments_count = shipments_qs.filter(shipment_status=Shipment.STATUS_DELAYED).count()
        shipments_at_risk_count = shipments_qs.filter(
            Q(shipment_status=Shipment.STATUS_DELAYED)
            | Q(purchase_order__risk_category=Supplier.RISK_HIGH)
            | Q(delay_days_estimated__gte=3.0)
        ).exclude(shipment_status=Shipment.STATUS_DELIVERED).count()

        inventories = list(Inventory.objects.select_related("supplier", "product").all())
        inventory_alerts = []
        for inv in inventories:
            intel = inv.compute_intelligence()
            if intel["shortage_risk_level"] in {"high", "medium"}:
                inventory_alerts.append(
                    {
                        "id": inv.id,
                        "material_id": inv.material_id,
                        "sku": inv.sku,
                        "material_name": inv.material_name,
                        "supplier_name": inv.supplier.company_name,
                        "current_quantity": inv.current_quantity,
                        "available_quantity": intel["available_quantity"],
                        "reorder_level": inv.reorder_level,
                        "days_of_supply": intel["days_of_supply"],
                        "shortage_risk_level": intel["shortage_risk_level"],
                        "projected_stockout_date": intel["projected_stockout_date"],
                        "recommended_reorder_qty": intel["recommended_reorder_qty"],
                    }
                )
        inventory_alerts.sort(key=lambda x: (0 if x["shortage_risk_level"] == "high" else 1, x["days_of_supply"]))

        # Overall Supply Chain Health Score (0-100) from real DB state
        avg_reliability = active_suppliers_qs.aggregate(avg=Avg("reliability_score"))["avg"] or 75.0
        total_active_shipments = max(1, shipments_qs.exclude(shipment_status=Shipment.STATUS_DELIVERED).count())
        on_track_ratio = max(0.0, 1.0 - (shipments_at_risk_count / total_active_shipments))
        inv_healthy_ratio = 1.0 if not inventories else max(0.0, 1.0 - (len(inventory_alerts) / len(inventories)))
        unresolved_critical = RiskAlert.objects.filter(is_resolved=False, severity__in=["high", "critical"]).count()
        alert_penalty = min(18.0, unresolved_critical * 2.2)

        health_score = round(
            max(
                0.0,
                min(
                    100.0,
                    0.48 * avg_reliability + 28.0 * on_track_ratio + 24.0 * inv_healthy_ratio - alert_penalty,
                ),
            ),
            1,
        )

        disruption_watch = [
            {
                "id": po.id,
                "po_number": po.po_number,
                "supplier_id": po.supplier_id,
                "supplier_name": po.supplier.company_name,
                "product_name": po.product.name,
                "order_value": float(po.order_value),
                "expected_delivery": po.expected_delivery.isoformat(),
                "status": po.status,
                "shipping_method": po.shipping_method,
                "disruption_probability": po.disruption_probability,
                "risk_category": po.risk_category,
                "predicted_delay_days": po.predicted_delay_days,
            }
            for po in orders_in_progress_qs.select_related("supplier", "product").order_by("-disruption_probability")[:6]
        ]

        supplier_performance = [
            {
                "id": s.id,
                "supplier_code": s.supplier_code,
                "company_name": s.company_name,
                "country": s.country,
                "material_category": s.material_category,
                "reliability_score": s.reliability_score,
                "on_time_delivery_rate": s.on_time_delivery_rate,
                "disruption_probability": s.disruption_probability,
                "risk_category": s.risk_category,
                "performance_trend": s.performance_trend,
                "is_anomaly": s.is_anomaly,
            }
            for s in active_suppliers_qs.order_by("reliability_score")[:8]
        ]

        delivery_forecast = [
            {
                "id": sh.id,
                "shipment_code": sh.shipment_code,
                "po_number": sh.purchase_order.po_number,
                "supplier_name": sh.supplier.company_name,
                "origin": sh.origin,
                "destination": sh.destination,
                "transport_mode": sh.transport_mode,
                "expected_arrival": sh.expected_arrival.isoformat(),
                "predicted_arrival": (
                    sh.predicted_arrival.isoformat()
                    if sh.predicted_arrival
                    else (sh.expected_arrival + timedelta(days=int(round(sh.delay_days_estimated)))).isoformat()
                ),
                "delay_days_estimated": sh.delay_days_estimated,
                "shipment_status": sh.shipment_status,
                "progress_percent": sh.progress_percent,
            }
            for sh in shipments_qs.exclude(shipment_status=Shipment.STATUS_DELIVERED).order_by("expected_arrival")[:8]
        ]

        recent_operations = [
            {
                "id": log.id,
                "action": log.action,
                "entity_type": log.entity_type,
                "entity_id": log.entity_id,
                "details": log.details,
                "username": log.user.username if log.user else "system",
                "created_at": log.created_at.isoformat(),
            }
            for log in AuditLog.objects.select_related("user").order_by("-created_at")[:10]
        ]

        return Response(
            {
                "summary": {
                    "active_suppliers": active_suppliers_count,
                    "orders_in_progress": orders_in_progress_count,
                    "shipments_at_risk": shipments_at_risk_count,
                    "delayed_shipments": delayed_shipments_count,
                    "high_risk_suppliers": high_risk_suppliers_count,
                    "inventory_shortage_warnings": len(inventory_alerts),
                    "supply_chain_health_score": health_score,
                    "open_recommendations": Recommendation.objects.filter(status="open").count(),
                    "unresolved_alerts": RiskAlert.objects.filter(is_resolved=False).count(),
                },
                "disruption_watch": disruption_watch,
                "supplier_performance": supplier_performance,
                "delivery_forecast": delivery_forecast,
                "inventory_alerts": inventory_alerts[:6],
                "recent_operations": recent_operations,
            }
        )


class RiskMatrixAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        suppliers = list(Supplier.objects.all())
        predictor = get_predictor()
        thresholds = predictor.manifest.get(
            "risk_thresholds", {"low_max": 0.30, "medium_max": 0.65, "description": "Low < 0.30, Medium 0.30-0.649, High >= 0.65"}
        )

        active_statuses = [
            PurchaseOrder.STATUS_CONFIRMED,
            PurchaseOrder.STATUS_PROCESSING,
            PurchaseOrder.STATUS_SHIPPED,
            PurchaseOrder.STATUS_DELAYED,
        ]
        orders = list(PurchaseOrder.objects.filter(status__in=active_statuses).select_related("supplier", "product"))

        orders_by_sup = defaultdict(list)
        for po in orders:
            orders_by_sup[po.supplier_id].append(po)

        matrix_items = []
        sup_counts = {"high": 0, "medium": 0, "low": 0}
        for sup in suppliers:
            sup_counts[sup.risk_category] = sup_counts.get(sup.risk_category, 0) + 1
            sup_orders = orders_by_sup.get(sup.id, [])
            latest_pred = PredictionRecord.objects.filter(supplier=sup).order_by("-created_at").first()
            factors = latest_pred.contributing_factors if latest_pred and latest_pred.contributing_factors else []
            if not factors:
                live = predictor.predict_order(
                    {
                        "supplier_on_time_rate": sup.on_time_delivery_rate,
                        "supplier_avg_delay_days": sup.avg_delay_days,
                        "lead_time_variation": sup.lead_time_variation,
                        "historical_delay_frequency": max(0.0, 1.0 - sup.on_time_delivery_rate),
                        "supplier_fulfillment_rate": sup.fulfillment_rate,
                        "historical_disruptions_count": sup.historical_disruptions_count,
                        "planned_lead_time_days": sup.average_lead_time_days,
                    }
                )
                factors = live["contributing_factors"]

            recs = list(
                Recommendation.objects.filter(supplier=sup, status="open").values(
                    "id", "title", "recommended_action", "risk_level", "reason"
                )[:3]
            )

            matrix_items.append(
                {
                    "id": sup.id,
                    "supplier_code": sup.supplier_code,
                    "company_name": sup.company_name,
                    "country": sup.country,
                    "material_category": sup.material_category,
                    "reliability_score": sup.reliability_score,
                    "disruption_probability": sup.disruption_probability,
                    "risk_category": sup.risk_category,
                    "on_time_delivery_rate": sup.on_time_delivery_rate,
                    "avg_delay_days": sup.avg_delay_days,
                    "lead_time_variation": sup.lead_time_variation,
                    "is_anomaly": sup.is_anomaly,
                    "anomaly_score": sup.anomaly_score,
                    "active_order_count": len(sup_orders),
                    "active_order_value": round(sum(float(o.order_value) for o in sup_orders), 2),
                    "contributing_factors": factors,
                    "related_orders": [
                        {
                            "id": o.id,
                            "po_number": o.po_number,
                            "product_name": o.product.name,
                            "order_value": float(o.order_value),
                            "status": o.status,
                            "disruption_probability": o.disruption_probability,
                            "predicted_delay_days": o.predicted_delay_days,
                        }
                        for o in sup_orders[:5]
                    ],
                    "recommendations": recs,
                }
            )

        at_risk_orders = [o for o in orders if o.risk_category in {"high", "medium"}]
        inv_exposure = 0.0
        inv_at_risk_count = 0
        for inv in Inventory.objects.select_related("supplier", "product").all():
            intel = inv.compute_intelligence()
            if intel["shortage_risk_level"] in {"high", "medium"}:
                inv_at_risk_count += 1
                unit_cost = float(inv.product.unit_cost) if inv.product else 50.0
                inv_exposure += intel["recommended_reorder_qty"] * unit_cost

        return Response(
            {
                "thresholds": thresholds,
                "distribution": {
                    "high_risk_suppliers": sup_counts["high"],
                    "medium_risk_suppliers": sup_counts["medium"],
                    "low_risk_suppliers": sup_counts["low"],
                    "at_risk_orders": len(at_risk_orders),
                    "at_risk_order_value": round(sum(float(o.order_value) for o in at_risk_orders), 2),
                    "inventory_at_risk_items": inv_at_risk_count,
                    "inventory_exposure_value": round(inv_exposure, 2),
                },
                "matrix_items": matrix_items,
            }
        )


class TrendsAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        start_date = parse_date(request.query_params.get("start_date", ""))
        end_date = parse_date(request.query_params.get("end_date", ""))
        supplier_id = request.query_params.get("supplier_id")

        po_qs = PurchaseOrder.objects.select_related("supplier", "product").all()
        perf_qs = SupplierPerformance.objects.select_related("supplier").all()
        ship_qs = Shipment.objects.select_related("supplier", "purchase_order").all()

        if start_date:
            po_qs = po_qs.filter(order_date__gte=start_date)
            perf_qs = perf_qs.filter(recorded_date__gte=start_date)
            ship_qs = ship_qs.filter(expected_arrival__gte=start_date)
        if end_date:
            po_qs = po_qs.filter(order_date__lte=end_date)
            perf_qs = perf_qs.filter(recorded_date__lte=end_date)
            ship_qs = ship_qs.filter(expected_arrival__lte=end_date)
        if supplier_id:
            po_qs = po_qs.filter(supplier_id=supplier_id)
            perf_qs = perf_qs.filter(supplier_id=supplier_id)
            ship_qs = ship_qs.filter(supplier_id=supplier_id)

        # 1. Supplier reliability & delay trends grouped by month
        perf_by_month = defaultdict(list)
        for snap in perf_qs:
            key = snap.recorded_date.strftime("%Y-%m")
            perf_by_month[key].append(snap)

        reliability_trends = []
        for month_key in sorted(perf_by_month.keys()):
            items = perf_by_month[month_key]
            reliability_trends.append(
                {
                    "period": month_key,
                    "avg_reliability_score": round(sum(i.reliability_score for i in items) / len(items), 2),
                    "avg_on_time_rate": round((sum(i.on_time_rate for i in items) / len(items)) * 100, 1),
                    "avg_delay_days": round(sum(i.avg_delay_days for i in items) / len(items), 2),
                    "avg_disruption_probability": round((sum(i.disruption_probability for i in items) / len(items)) * 100, 1),
                }
            )

        # 2. Monthly disruption probability & procurement spend from PurchaseOrders
        po_by_month = defaultdict(list)
        for po in po_qs:
            po_by_month[po.order_date.strftime("%Y-%m")].append(po)

        monthly_orders = []
        for month_key in sorted(po_by_month.keys()):
            items = po_by_month[month_key]
            monthly_orders.append(
                {
                    "period": month_key,
                    "order_count": len(items),
                    "total_value": round(sum(float(i.order_value) for i in items), 2),
                    "avg_disruption_pct": round((sum(i.disruption_probability for i in items) / len(items)) * 100, 1),
                    "avg_predicted_delay": round(sum(i.predicted_delay_days for i in items) / len(items), 2),
                }
            )

        # 3. Transportation mode performance
        mode_buckets = defaultdict(list)
        for sh in ship_qs:
            mode_buckets[sh.transport_mode].append(sh)

        transportation_performance = []
        for mode, items in mode_buckets.items():
            delayed = sum(1 for s in items if s.shipment_status == Shipment.STATUS_DELAYED)
            transportation_performance.append(
                {
                    "mode": mode,
                    "shipment_count": len(items),
                    "delayed_count": delayed,
                    "on_track_pct": round(((len(items) - delayed) / len(items)) * 100, 1),
                    "avg_delay_days": round(sum(s.delay_days_estimated for s in items) / len(items), 2),
                }
            )

        # 4. Supplier comparison
        sup_qs = Supplier.objects.all()
        if supplier_id:
            sup_qs = sup_qs.filter(pk=supplier_id)
        supplier_comparison = [
            {
                "id": s.id,
                "name": s.company_name,
                "supplier_code": s.supplier_code,
                "reliability_score": s.reliability_score,
                "on_time_pct": round(s.on_time_delivery_rate * 100, 1),
                "disruption_pct": round(s.disruption_probability * 100, 1),
                "avg_delay_days": s.avg_delay_days,
                "risk_category": s.risk_category,
            }
            for s in sup_qs.order_by("-reliability_score")[:12]
        ]

        # 5. Inventory shortage distribution & procurement status breakdown
        inv_counts = {"low": 0, "medium": 0, "high": 0}
        inv_items = Inventory.objects.select_related("supplier", "product").all()
        if supplier_id:
            inv_items = inv_items.filter(supplier_id=supplier_id)
        for inv in inv_items:
            lvl = inv.compute_intelligence()["shortage_risk_level"]
            inv_counts[lvl] = inv_counts.get(lvl, 0) + 1

        status_breakdown = list(po_qs.values("status").annotate(count=Count("id"), total_value=Sum("order_value")).order_by("status"))
        for row in status_breakdown:
            row["total_value"] = float(row["total_value"] or 0.0)

        return Response(
            {
                "supplier_reliability_trends": reliability_trends,
                "monthly_disruption_and_procurement": monthly_orders,
                "transportation_performance": transportation_performance,
                "supplier_comparison": supplier_comparison,
                "inventory_shortage_breakdown": [
                    {"name": "Low Risk", "value": inv_counts["low"]},
                    {"name": "Medium Risk", "value": inv_counts["medium"]},
                    {"name": "High Risk", "value": inv_counts["high"]},
                ],
                "procurement_status_breakdown": status_breakdown,
            }
        )
