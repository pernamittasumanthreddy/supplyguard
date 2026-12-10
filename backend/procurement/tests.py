from datetime import date, timedelta
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.test import TestCase

from procurement.models import Product, PurchaseOrder
from suppliers.models import Supplier


class ProcurementTransitionTests(TestCase):
    def test_invalid_transition_raises_validation_error(self):
        sup = Supplier.objects.create(
            supplier_code="SUP-TST-2",
            company_name="Test Corp",
            location="Oslo",
            country="Norway",
            material_category="Polymers",
        )
        prod = Product.objects.create(sku="SKU-TST-1", name="Test Resin", category="Polymers", unit_cost=Decimal("50.00"))
        po = PurchaseOrder.objects.create(
            po_number="PO-TST-1",
            supplier=sup,
            product=prod,
            quantity=10,
            order_value=Decimal("500.00"),
            order_date=date.today(),
            expected_delivery=date.today() + timedelta(days=10),
            destination="Rotterdam",
        )
        with self.assertRaises(ValidationError):
            po.validate_status_transition(PurchaseOrder.STATUS_DELIVERED)
