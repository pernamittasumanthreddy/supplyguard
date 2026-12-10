"""Prediction, Risk Assessment, and Explainable Recommendation services."""

from __future__ import annotations

from datetime import date, datetime, timezone as dt_timezone
from typing import Any

from django.utils.dateparse import parse_date, parse_datetime

from inventory.models import Inventory
from ml.inference.predictor import get_predictor
from notifications.models import Notification
from predictions.models import ModelVersion, PredictionRecord, Recommendation, RiskAlert
from procurement.models import PurchaseOrder
from suppliers.models import Supplier


def sync_active_model_version() -> ModelVersion | None:
    """Ensure the latest trained ML manifest is recorded in ModelVersion."""
    try:
        predictor = get_predictor()
    except FileNotFoundError:
        return None
    m = predictor.manifest
    version_str = m["version"]
    existing = ModelVersion.objects.filter(version=version_str).first()
    if existing:
        return existing

    ModelVersion.objects.filter(is_active=True).update(is_active=False)
    trained_dt = parse_datetime(m["trained_at"]) or datetime.now(dt_timezone.utc)
    cls_algo = m["disruption_classification"]["selected_algorithm"]
    reg_algo = m["delay_regression"]["selected_algorithm"]

    return ModelVersion.objects.create(
        version=version_str,
        algorithm_classifier=cls_algo,
        algorithm_regressor=reg_algo,
        data_source=m.get("data_source", "synthetic_benchmark_v1"),
        trained_at=trained_dt,
        classification_metrics=m["disruption_classification"]["candidates"][cls_algo]["test_metrics"],
        regression_metrics=m["delay_regression"]["candidates"][reg_algo]["test_metrics"],
        anomaly_metadata=m.get("anomaly_detection", {}),
        risk_thresholds=m.get("risk_thresholds", {}),
        artifact_path=str(predictor.models_dir / version_str),
        is_active=True,
    )


def _seasonal_demand_for_month(month: int) -> float:
    if month in (10, 11, 12):
        return 1.28
    if month in (3, 4):
        return 1.12
    return 0.98


def run_and_store_order_prediction(po: PurchaseOrder) -> dict[str, Any]:
    """Run live ML prediction on a PurchaseOrder and persist PredictionRecord + alerts."""
    sync_active_model_version()
    predictor = get_predictor()

    supplier = po.supplier
    inv = Inventory.objects.filter(product=po.product).first()
    inv_ratio = 1.2
    if inv and inv.reorder_level > 0:
        inv_ratio = round(inv.available_quantity / float(inv.reorder_level), 3)

    lead_days = max(1, (po.expected_delivery - po.order_date).days)
    payload = {
        "supplier_on_time_rate": supplier.on_time_delivery_rate,
        "supplier_avg_delay_days": supplier.avg_delay_days,
        "lead_time_variation": supplier.lead_time_variation,
        "historical_delay_frequency": max(0.0, 1.0 - supplier.on_time_delivery_rate),
        "supplier_fulfillment_rate": supplier.fulfillment_rate,
        "historical_disruptions_count": supplier.historical_disruptions_count,
        "order_quantity": po.quantity,
        "order_value": float(po.order_value),
        "transport_mode": po.shipping_method,
        "priority_level": po.priority,
        "distance_km": po.distance_km,
        "planned_lead_time_days": lead_days,
        "seasonal_demand_index": _seasonal_demand_for_month(po.order_date.month),
        "inventory_availability_ratio": inv_ratio,
        "order_month": po.order_date.month,
    }

    result = predictor.predict_order(payload, expected_delivery=po.expected_delivery)
    anom = predictor.detect_supplier_anomaly(
        {
            "on_time_delivery_rate": supplier.on_time_delivery_rate,
            "avg_delay_days": supplier.avg_delay_days,
            "lead_time_variation": supplier.lead_time_variation,
            "historical_delay_frequency": max(0.0, 1.0 - supplier.on_time_delivery_rate),
            "fulfillment_rate": supplier.fulfillment_rate,
            "historical_disruptions_count": supplier.historical_disruptions_count,
            "average_lead_time_days": supplier.average_lead_time_days,
        }
    )

    po.disruption_probability = result["disruption_probability"]
    po.risk_category = result["risk_category"]
    po.predicted_delay_days = result["expected_delay_days"]
    po.save(update_fields=["disruption_probability", "risk_category", "predicted_delay_days", "updated_at"])

    arr_date = parse_date(result["predicted_arrival_date"]) if result.get("predicted_arrival_date") else None
    shipment = po.shipments.order_by("-created_at").first()

    PredictionRecord.objects.create(
        purchase_order=po,
        shipment=shipment,
        supplier=supplier,
        model_version=result["model_version"],
        disruption_probability=result["disruption_probability"],
        risk_category=result["risk_category"],
        expected_delay_days=result["expected_delay_days"],
        delay_probability=result["delay_probability"],
        confidence_lower_days=result["confidence_interval"]["lower_days"],
        confidence_upper_days=result["confidence_interval"]["upper_days"],
        predicted_arrival_date=arr_date,
        contributing_factors=result["contributing_factors"],
        is_anomaly=anom["is_anomaly"],
        anomaly_score=anom["anomaly_score"],
    )

    if result["risk_category"] == Supplier.RISK_HIGH:
        _ensure_high_risk_order_alert_and_notification(po, result)

    return {**result, "anomaly_assessment": anom}


def _ensure_high_risk_order_alert_and_notification(po: PurchaseOrder, prediction: dict[str, Any]) -> None:
    if not RiskAlert.objects.filter(purchase_order=po, alert_type="disruption_risk", is_resolved=False).exists():
        prob_pct = round(prediction["disruption_probability"] * 100, 1)
        delay = prediction["expected_delay_days"]
        RiskAlert.objects.create(
            title=f"High disruption risk on {po.po_number}",
            severity="high" if po.priority != "critical" else "critical",
            alert_type="disruption_risk",
            supplier=po.supplier,
            purchase_order=po,
            probability=prediction["disruption_probability"],
            message=(
                f"{po.po_number} ({po.product.name}) from {po.supplier.company_name} shows "
                f"{prob_pct}% disruption probability with +{delay}d estimated delay."
            ),
        )
        Notification.objects.create(
            title=f"High-Risk Purchase Order: {po.po_number}",
            message=(
                f"Disruption probability {prob_pct}% predicted for {po.supplier.company_name} "
                f"(+{delay} days expected delay)."
            ),
            priority="critical" if po.priority == "critical" else "high",
            entity_type="PurchaseOrder",
            entity_id=str(po.id),
        )


def generate_recommendations_from_database() -> dict[str, int]:
    """
    Combine ML risk scores, anomaly flags, and explainable operational rules
    to generate actionable procurement and inventory recommendations.
    """
    created_recs = 0
    created_alerts = 0

    # 1. High-risk suppliers -> review & alternative qualified supplier lookup
    for sup in Supplier.objects.filter(risk_category=Supplier.RISK_HIGH):
        alt = (
            Supplier.objects.filter(material_category=sup.material_category, risk_category=Supplier.RISK_LOW)
            .exclude(pk=sup.pk)
            .order_by("-reliability_score")
            .first()
        )
        alt_text = (
            f"Shift 30-50% allocation to qualified alternative {alt.company_name} "
            f"(reliability {alt.reliability_score}/100, risk {round(alt.disruption_probability * 100, 1)}%)."
            if alt
            else f"Qualify a backup supplier in {sup.material_category} to reduce single-source exposure."
        )
        if not Recommendation.objects.filter(supplier=sup, category="supplier_diversification", status="open").exists():
            Recommendation.objects.create(
                title=f"Mitigate high disruption risk: {sup.company_name}",
                category="supplier_diversification",
                risk_level=Supplier.RISK_HIGH,
                reason=(
                    f"{sup.company_name} has a disruption probability of {round(sup.disruption_probability * 100, 1)}%, "
                    f"on-time delivery of {round(sup.on_time_delivery_rate * 100, 1)}%, and reliability score {sup.reliability_score}/100."
                ),
                recommended_action=alt_text,
                supporting_data={
                    "reliability_score": sup.reliability_score,
                    "disruption_probability": sup.disruption_probability,
                    "on_time_delivery_rate": sup.on_time_delivery_rate,
                    "alternative_supplier": alt.company_name if alt else None,
                },
                supplier=sup,
            )
            created_recs += 1

    # 2. Anomalous suppliers -> investigate lead-time shifts
    for sup in Supplier.objects.filter(is_anomaly=True):
        if not Recommendation.objects.filter(supplier=sup, category="anomaly_investigation", status="open").exists():
            Recommendation.objects.create(
                title=f"Investigate lead-time anomaly: {sup.company_name}",
                category="anomaly_investigation",
                risk_level=sup.risk_category,
                reason=(
                    f"Isolation Forest flagged unusual behavioral metrics for {sup.company_name} "
                    f"(lead-time variation {sup.lead_time_variation}d, avg delay {sup.avg_delay_days}d). "
                    f"Note: anomaly indicates statistical deviation, not a confirmed disruption."
                ),
                recommended_action="Audit recent carrier manifests and confirm capacity with supplier operations lead.",
                supporting_data={
                    "anomaly_score": sup.anomaly_score,
                    "lead_time_variation": sup.lead_time_variation,
                    "avg_delay_days": sup.avg_delay_days,
                },
                supplier=sup,
            )
            created_recs += 1

    # 3. Critical / high-risk active Purchase Orders -> expedite or reroute
    active_high_pos = PurchaseOrder.objects.filter(
        risk_category=Supplier.RISK_HIGH,
        status__in=[PurchaseOrder.STATUS_CONFIRMED, PurchaseOrder.STATUS_PROCESSING, PurchaseOrder.STATUS_SHIPPED, PurchaseOrder.STATUS_DELAYED],
    ).select_related("supplier", "product")

    for po in active_high_pos:
        if not Recommendation.objects.filter(purchase_order=po, category="order_expedite", status="open").exists():
            Recommendation.objects.create(
                title=f"Prioritize & expedite {po.po_number} ({po.product.name})",
                category="order_expedite",
                risk_level=Supplier.RISK_HIGH,
                reason=(
                    f"{po.po_number} carries {round(po.disruption_probability * 100, 1)}% disruption risk "
                    f"and +{po.predicted_delay_days}d estimated delay via {po.get_shipping_method_display()}."
                ),
                recommended_action=(
                    "Evaluate expedited air/rail split-shipment for urgent units and pre-book customs clearance."
                    if po.shipping_method == "sea"
                    else "Escalate carrier priority SLA and confirm daily checkpoint updates."
                ),
                supporting_data={
                    "po_number": po.po_number,
                    "disruption_probability": po.disruption_probability,
                    "predicted_delay_days": po.predicted_delay_days,
                    "order_value": float(po.order_value),
                },
                supplier=po.supplier,
                purchase_order=po,
            )
            created_recs += 1

    # 4. Inventory shortage risk -> increase safety stock / trigger reorder
    for inv in Inventory.objects.select_related("supplier", "product").all():
        intel = inv.compute_intelligence()
        if intel["shortage_risk_level"] in {"high", "medium"}:
            if not Recommendation.objects.filter(inventory=inv, category="safety_stock", status="open").exists():
                Recommendation.objects.create(
                    title=f"Replenish {inv.material_name} ({inv.sku})",
                    category="safety_stock",
                    risk_level="high" if intel["shortage_risk_level"] == "high" else "medium",
                    reason=(
                        f"Available stock ({intel['available_quantity']} {inv.unit_of_measure}) covers "
                        f"{intel['days_of_supply']} days against a {inv.lead_time_days}d lead time; "
                        f"incoming at-risk stock: {intel['incoming_at_risk_quantity']} units."
                    ),
                    recommended_action=f"Issue replenishment order for {max(intel['recommended_reorder_qty'], inv.reorder_level)} {inv.unit_of_measure}.",
                    supporting_data=intel,
                    supplier=inv.supplier,
                    inventory=inv,
                )
                created_recs += 1

            if intel["shortage_risk_level"] == "high" and not RiskAlert.objects.filter(
                inventory=inv, alert_type="inventory_shortage", is_resolved=False
            ).exists():
                RiskAlert.objects.create(
                    title=f"Stockout risk on {inv.material_name} ({inv.sku})",
                    severity="high",
                    alert_type="inventory_shortage",
                    supplier=inv.supplier,
                    inventory=inv,
                    probability=0.85,
                    message=(
                        f"Only {intel['days_of_supply']} days of supply left (projected stockout {intel['projected_stockout_date']})."
                    ),
                )
                Notification.objects.create(
                    title=f"Inventory Shortage Warning: {inv.sku}",
                    message=f"{inv.material_name} has {intel['days_of_supply']} days of supply remaining.",
                    priority="high",
                    entity_type="Inventory",
                    entity_id=str(inv.id),
                )
                created_alerts += 1

    return {"recommendations_created": created_recs, "alerts_created": created_alerts}
