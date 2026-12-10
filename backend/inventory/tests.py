from django.test import TestCase

from inventory.models import Inventory
from suppliers.models import Supplier


class InventoryIntelligenceTests(TestCase):
    def test_available_quantity_and_shortage_computation(self):
        sup = Supplier.objects.create(
            supplier_code="SUP-TST-4",
            company_name="Metal Corp",
            location="Chicago",
            country="USA",
            material_category="Steel & Alloys",
        )
        inv = Inventory.objects.create(
            material_id="MAT-TST-1",
            sku="SKU-INV-1",
            material_name="Steel Plate",
            supplier=sup,
            current_quantity=40,
            reserved_quantity=10,
            reorder_level=100,
            minimum_stock=50,
            average_daily_demand=10.0,
            lead_time_days=14,
        )
        intel = inv.compute_intelligence()
        self.assertEqual(intel["available_quantity"], 30)
        self.assertEqual(intel["shortage_risk_level"], "high")
        self.assertTrue(intel["needs_reorder"])
