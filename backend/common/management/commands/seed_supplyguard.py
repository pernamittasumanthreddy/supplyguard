"""
Management command to seed SupplyGuard with initial operational records
and run genuine ML scoring across suppliers, purchase orders, and inventory.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone as dt_timezone
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import User, UserProfile
from inventory.models import Inventory, InventoryTransaction
from predictions.services import generate_recommendations_from_database, run_and_store_order_prediction
from procurement.models import Product, PurchaseOrder, PurchaseOrderItem
from shipments.models import Shipment, ShipmentEvent
from suppliers.models import Supplier, SupplierPerformance
from suppliers.views import _recalculate_supplier_ml_fields


class Command(BaseCommand):
    help = "Seed SupplyGuard database with demo roles, suppliers, orders, shipments, inventory, and ML predictions."

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write("Seeding SupplyGuard operational workspace...")

        # 1. Users & Roles
        users_spec = [
            ("admin", "admin@supplyguard.io", "SupplyGuardAdmin!2026", UserProfile.ROLE_ADMIN, "Elena", "Vance", "Chief Operations Admin", "Executive Operations"),
            ("manager", "manager@supplyguard.io", "SupplyGuardManager!2026", UserProfile.ROLE_MANAGER, "Marcus", "Thorne", "VP Global Procurement", "Strategic Sourcing"),
            ("analyst", "analyst@supplyguard.io", "SupplyGuardAnalyst!2026", UserProfile.ROLE_ANALYST, "Priya", "Nair", "Senior Risk Analyst", "Supply Chain Intelligence"),
        ]
        created_users = {}
        for username, email, pwd, role, first, last, title, dept in users_spec:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={"email": email, "first_name": first, "last_name": last, "is_staff": role == UserProfile.ROLE_ADMIN},
            )
            if created:
                user.set_password(pwd)
                user.save()
            UserProfile.objects.update_or_create(
                user=user,
                defaults={"role": role, "job_title": title, "department": dept, "organization": "SupplyGuard Global Ops"},
            )
            created_users[username] = user

        # 2. Suppliers (with real logistics hub coordinates)
        suppliers_data = [
            ("SUP-101", "Nordic Maritime Metals", "Hamburg Port, Germany", "Germany", "Europe", 53.5413, 9.9841, "Steel & Alloys", "Henrik Lindqvist", "h.lindqvist@nordicmetals.example", "+49 40 555019", 16, 0.94, 0.98, 0.7, 1.1, 0.01, 0),
            ("SUP-102", "Shenzhen MicroFab Corp", "Shenzhen, Guangdong", "China", "Asia-Pacific", 22.5431, 114.0579, "Semiconductors", "Wei Zhang", "wzhang@szmicrofab.example", "+86 755 889012", 26, 0.64, 0.84, 6.2, 5.4, 0.07, 5),
            ("SUP-103", "Rotterdam Polymer Works", "Rotterdam, Netherlands", "Netherlands", "Europe", 51.9244, 4.4777, "Polymers", "Sanne de Vries", "s.devries@rpw.example", "+31 10 442108", 12, 0.91, 0.96, 1.1, 1.5, 0.02, 1),
            ("SUP-104", "Pacific Rim Precision", "Busan Port, South Korea", "South Korea", "Asia-Pacific", 35.1028, 129.0403, "Precision Parts", "Min-Jun Park", "mjpark@pacificrim.example", "+82 51 772310", 21, 0.79, 0.90, 3.4, 3.2, 0.03, 2),
            ("SUP-105", "Great Lakes Industrial", "Chicago, Illinois", "United States", "North America", 41.8781, -87.6298, "Packaging", "Claire Mercer", "cmercer@greatlakesind.example", "+1 312 555 0144", 7, 0.96, 0.99, 0.4, 0.7, 0.005, 0),
            ("SUP-106", "Kobe Marine Electronics", "Kobe Port, Japan", "Japan", "Asia-Pacific", 34.6901, 135.1955, "Electronics", "Kenji Sato", "ksato@kobemarine.example", "+81 78 332910", 19, 0.89, 0.95, 1.5, 1.9, 0.01, 1),
            ("SUP-107", "Monterrey Chassis & Forge", "Monterrey, Nuevo Leon", "Mexico", "North America", 25.6866, -100.3161, "Steel & Alloys", "Mateo Alvarez", "malvarez@mtyforge.example", "+52 81 804022", 11, 0.72, 0.87, 4.8, 4.6, 0.05, 4),
            ("SUP-108", "Singapore Valve & Control", "Jurong Port, Singapore", "Singapore", "Asia-Pacific", 1.3099, 103.7196, "Precision Parts", "Aaron Tan", "atan@sgvalve.example", "+65 6555 2109", 24, 0.58, 0.79, 8.1, 6.8, 0.08, 6),
        ]

        suppliers_map = {}
        today = date.today()
        for idx, (code, name, loc, country, region, lat, lng, cat, cname, cemail, cphone, lead, otr, ful, avgd, ltv, canr, disr) in enumerate(suppliers_data):
            sup, _ = Supplier.objects.update_or_create(
                supplier_code=code,
                defaults={
                    "company_name": name,
                    "location": loc,
                    "country": country,
                    "region": region,
                    "latitude": lat,
                    "longitude": lng,
                    "material_category": cat,
                    "contact_name": cname,
                    "contact_email": cemail,
                    "contact_phone": cphone,
                    "average_lead_time_days": lead,
                    "on_time_delivery_rate": otr,
                    "fulfillment_rate": ful,
                    "avg_delay_days": avgd,
                    "lead_time_variation": ltv,
                    "cancellation_rate": canr,
                    "historical_disruptions_count": disr,
                },
            )
            _recalculate_supplier_ml_fields(sup)
            suppliers_map[code] = sup

            # 6 months of historical SupplierPerformance snapshots
            for m_offset in range(6, 0, -1):
                snap_date = (today.replace(day=1) - timedelta(days=30 * m_offset))
                jitter = ((m_offset % 3) - 1) * 0.02
                hist_otr = max(0.42, min(0.99, otr + jitter))
                hist_rel = max(35.0, min(99.0, sup.reliability_score + ((m_offset % 2) * 2.5 - 1.2)))
                SupplierPerformance.objects.update_or_create(
                    supplier=sup,
                    recorded_date=snap_date,
                    defaults={
                        "on_time_rate": round(hist_otr, 3),
                        "avg_delay_days": round(max(0.2, avgd - jitter * 10), 2),
                        "lead_time_variation": round(max(0.4, ltv - jitter * 5), 2),
                        "fulfillment_rate": ful,
                        "reliability_score": round(hist_rel, 2),
                        "disruption_probability": round(sup.disruption_probability, 3),
                        "risk_category": sup.risk_category,
                        "orders_completed": 10 + (idx % 6) + m_offset,
                        "disruptions_count": max(0, disr // 2 if m_offset % 2 == 0 else 0),
                    },
                )

        # 3. Products
        products_data = [
            ("SKU-ST-401", "Cold-Rolled Structural Steel Coil", "Steel & Alloys", Decimal("840.00"), "tons", "critical"),
            ("SKU-SC-902", "Automotive Power Control MCU", "Semiconductors", Decimal("42.50"), "units", "critical"),
            ("SKU-PL-210", "High-Density Polyethylene Resin", "Polymers", Decimal("1650.00"), "tons", "high"),
            ("SKU-PP-518", "Hydraulic Actuator Assembly", "Precision Parts", Decimal("315.00"), "units", "high"),
            ("SKU-PK-105", "Heavy-Duty Export Pallet Crates", "Packaging", Decimal("28.00"), "units", "medium"),
            ("SKU-EL-774", "Marine Telemetry Sensor Module", "Electronics", Decimal("195.00"), "units", "high"),
        ]
        products_map = {}
        for sku, name, cat, cost, uom, crit in products_data:
            prod, _ = Product.objects.update_or_create(
                sku=sku,
                defaults={"name": name, "category": cat, "unit_cost": cost, "unit_of_measure": uom, "criticality": crit},
            )
            products_map[sku] = prod

        # 4. Inventory items
        inv_specs = [
            ("MAT-001", "SKU-ST-401", "Cold-Rolled Structural Steel Coil", "SUP-101", 210, 45, 120, 60, 11.5, 16, "tons", "Rotterdam Hub A"),
            ("MAT-002", "SKU-SC-902", "Automotive Power Control MCU", "SUP-102", 620, 310, 800, 350, 42.0, 26, "units", "Savannah Tech Vault"),
            ("MAT-003", "SKU-PL-210", "High-Density Polyethylene Resin", "SUP-103", 145, 25, 90, 40, 6.2, 12, "tons", "Antwerp Terminal B"),
            ("MAT-004", "SKU-PP-518", "Hydraulic Actuator Assembly", "SUP-104", 190, 60, 180, 90, 12.0, 21, "units", "Long Beach Annex"),
            ("MAT-005", "SKU-PK-105", "Heavy-Duty Export Pallet Crates", "SUP-105", 1850, 220, 600, 300, 45.0, 7, "units", "Chicago Yard 3"),
            ("MAT-006", "SKU-EL-774", "Marine Telemetry Sensor Module", "SUP-108", 95, 40, 160, 80, 9.5, 24, "units", "Savannah Tech Vault"),
        ]
        for mat_id, sku, mname, sup_code, cur, res, reord, min_s, demand, lead, uom, wh in inv_specs:
            inv, created = Inventory.objects.update_or_create(
                material_id=mat_id,
                defaults={
                    "sku": sku,
                    "material_name": mname,
                    "product": products_map[sku],
                    "supplier": suppliers_map[sup_code],
                    "current_quantity": cur,
                    "reserved_quantity": res,
                    "reorder_level": reord,
                    "minimum_stock": min_s,
                    "average_daily_demand": demand,
                    "lead_time_days": lead,
                    "unit_of_measure": uom,
                    "warehouse_location": wh,
                },
            )
            if created:
                InventoryTransaction.objects.create(
                    inventory=inv,
                    transaction_type=InventoryTransaction.TX_INBOUND,
                    quantity_change=cur,
                    reference_code="INIT-STOCK",
                    notes="Initial audited warehouse baseline",
                    performed_by=created_users["manager"],
                )

        # 5. Purchase Orders & Shipments
        po_specs = [
            ("PO-2026-1001", "SUP-102", "SKU-SC-902", 2400, -18, 8, None, "sea", "Port of Savannah, USA", 14200.0, "critical", "delayed"),
            ("PO-2026-1002", "SUP-108", "SKU-PP-518", 420, -14, 10, None, "sea", "Port of Long Beach, USA", 13600.0, "high", "shipped"),
            ("PO-2026-1003", "SUP-101", "SKU-ST-401", 180, -10, 6, None, "rail", "Rotterdam Hub, NL", 520.0, "normal", "shipped"),
            ("PO-2026-1004", "SUP-107", "SKU-ST-401", 260, -12, 4, None, "road", "Houston Rail Yard, USA", 910.0, "high", "delayed"),
            ("PO-2026-1005", "SUP-104", "SKU-PP-518", 550, -7, 14, None, "sea", "Long Beach Terminal, USA", 9600.0, "normal", "processing"),
            ("PO-2026-1006", "SUP-106", "SKU-EL-774", 320, -5, 14, None, "air", "Savannah Air Hub, USA", 11200.0, "high", "confirmed"),
            ("PO-2026-1007", "SUP-103", "SKU-PL-210", 120, -25, -13, -12, "road", "Antwerp Terminal, BE", 140.0, "normal", "delivered"),
            ("PO-2026-1008", "SUP-105", "SKU-PK-105", 1200, -20, -13, -13, "road", "Chicago Yard 3, USA", 180.0, "low", "delivered"),
            ("PO-2026-1009", "SUP-102", "SKU-SC-902", 1800, -3, 24, None, "air", "Savannah Tech Vault, USA", 13100.0, "critical", "confirmed"),
            ("PO-2026-1010", "SUP-108", "SKU-EL-774", 240, -16, 8, None, "sea", "Savannah Port, USA", 15800.0, "high", "shipped"),
        ]

        dest_coords = {
            "Port of Savannah, USA": (32.0809, -81.0912),
            "Savannah Port, USA": (32.0809, -81.0912),
            "Savannah Tech Vault, USA": (32.0809, -81.0912),
            "Savannah Air Hub, USA": (32.1276, -81.2021),
            "Port of Long Beach, USA": (33.7542, -118.2165),
            "Long Beach Terminal, USA": (33.7542, -118.2165),
            "Rotterdam Hub, NL": (51.9244, 4.4777),
            "Houston Rail Yard, USA": (29.7604, -95.3698),
            "Antwerp Terminal, BE": (51.2194, 4.4025),
            "Chicago Yard 3, USA": (41.8781, -87.6298),
        }

        for idx, (po_num, sup_code, sku, qty, o_off, e_off, a_off, mode, dest, dist, prio, st) in enumerate(po_specs, start=1):
            sup = suppliers_map[sup_code]
            prod = products_map[sku]
            order_dt = today + timedelta(days=o_off)
            exp_dt = today + timedelta(days=e_off)
            act_dt = (today + timedelta(days=a_off)) if a_off is not None else None
            val = Decimal(qty) * prod.unit_cost

            po, po_created = PurchaseOrder.objects.update_or_create(
                po_number=po_num,
                defaults={
                    "supplier": sup,
                    "product": prod,
                    "quantity": qty,
                    "order_value": val,
                    "order_date": order_dt,
                    "expected_delivery": exp_dt,
                    "actual_delivery": act_dt,
                    "shipping_method": mode,
                    "origin": sup.location,
                    "destination": dest,
                    "distance_km": dist,
                    "priority": prio,
                    "status": st,
                    "created_by": created_users["manager"],
                },
            )
            if po_created:
                PurchaseOrderItem.objects.create(
                    purchase_order=po,
                    product=prod,
                    quantity=qty,
                    unit_price=prod.unit_cost,
                )

            pred = run_and_store_order_prediction(po)

            # Create Shipment records for shipped / delayed / delivered orders
            if st in {"shipped", "delayed", "delivered"}:
                sh_code = f"SHP-{2026}-{100 + idx}"
                d_lat, d_lng = dest_coords.get(dest, (32.0809, -81.0912))
                sh_status = (
                    Shipment.STATUS_DELIVERED
                    if st == "delivered"
                    else (Shipment.STATUS_DELAYED if st == "delayed" else Shipment.STATUS_IN_TRANSIT)
                )
                prog = 100 if st == "delivered" else (58 if st == "delayed" else 68)
                est_delay = float(pred["expected_delay_days"])
                sh, sh_created = Shipment.objects.update_or_create(
                    shipment_code=sh_code,
                    defaults={
                        "purchase_order": po,
                        "supplier": sup,
                        "origin": sup.location,
                        "destination": dest,
                        "origin_lat": sup.latitude,
                        "origin_lng": sup.longitude,
                        "destination_lat": d_lat,
                        "destination_lng": d_lng,
                        "transport_mode": mode,
                        "carrier_name": "Maersk Maritime Line" if mode == "sea" else ("DB Cargo Rail" if mode == "rail" else "Atlas Freight Logistics"),
                        "tracking_reference": f"TRK-{sup_code}-{idx:03d}",
                        "departure_date": order_dt + timedelta(days=2),
                        "expected_arrival": exp_dt,
                        "actual_arrival": act_dt,
                        "predicted_arrival": exp_dt + timedelta(days=int(round(est_delay))),
                        "progress_percent": prog,
                        "shipment_status": sh_status,
                        "delay_days_estimated": est_delay,
                    },
                )
                if sh_created:
                    base_ts = datetime.combine(order_dt + timedelta(days=2), datetime.min.time(), tzinfo=dt_timezone.utc)
                    ShipmentEvent.objects.create(
                        shipment=sh,
                        event_type="dispatched",
                        location=sup.location,
                        description="Manifest verified and cargo loaded onto primary carrier.",
                        event_timestamp=base_ts,
                        recorded_by=created_users["manager"],
                    )
                    ShipmentEvent.objects.create(
                        shipment=sh,
                        event_type="weather_delay" if st == "delayed" else "in_transit_checkpoint",
                        location="Suez / Maritime Transit Corridor" if mode == "sea" else "Regional Customs Hub",
                        description=(
                            "Port terminal congestion and customs backlog reported."
                            if st == "delayed"
                            else "Cleared intermediate transit waypoint on schedule."
                        ),
                        event_timestamp=base_ts + timedelta(days=4),
                        recorded_by=created_users["analyst"],
                    )
                    if st == "delivered" and act_dt:
                        ShipmentEvent.objects.create(
                            shipment=sh,
                            event_type="delivered",
                            location=dest,
                            description="Received and checked into destination warehouse.",
                            event_timestamp=datetime.combine(act_dt, datetime.min.time(), tzinfo=dt_timezone.utc),
                            recorded_by=created_users["manager"],
                        )

        # 6. Generate explainable recommendations & inventory shortage alerts
        rec_stats = generate_recommendations_from_database()
        self.stdout.write(
            self.style.SUCCESS(
                f"SupplyGuard seeded: {Supplier.objects.count()} suppliers, "
                f"{PurchaseOrder.objects.count()} POs, {Shipment.objects.count()} shipments, "
                f"{Inventory.objects.count()} inventory items, {rec_stats['recommendations_created']} recommendations."
            )
        )
