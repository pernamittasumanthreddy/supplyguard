from datetime import date, timedelta
from decimal import Decimal

from django.test import TestCase

from procurement.models import Product, PurchaseOrder
from shipments.models import Shipment
from suppliers.models import Supplier


class ShipmentModelTests(TestCase):
    def test_shipment_string_representation(self):
        sup = Supplier.objects.create(
            supplier_code="SUP-TST-3",
            company_name="Cargo Co",
            location="Busan",
            country="South Korea",
            material_category="Electronics",
        )
        prod = Product.objects.create(sku="SKU-TST-2", name="Sensor", category="Electronics", unit_cost=Decimal("100.00"))
        po = PurchaseOrder.objects.create(
            po_number="PO-TST-2",
            supplier=sup,
            product=prod,
            quantity=5,
            order_value=Decimal("500.00"),
            order_date=date.today(),
            expected_delivery=date.today() + timedelta(days=14),
            destination="Savannah",
        )
        sh = Shipment.objects.create(
            shipment_code="SHP-TST-1",
            purchase_order=po,
            supplier=sup,
            origin="Busan",
            destination="Savannah",
            expected_arrival=date.today() + timedelta(days=14),
        )
        self.assertIn("SHP-TST-1", str(sh))
