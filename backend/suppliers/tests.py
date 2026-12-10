from django.test import TestCase

from suppliers.models import Supplier


class SupplierModelTests(TestCase):
    def test_supplier_str(self):
        sup = Supplier.objects.create(
            supplier_code="SUP-TST-1",
            company_name="Test Logistics GmbH",
            location="Hamburg",
            country="Germany",
            material_category="Steel & Alloys",
        )
        self.assertEqual(str(sup), "SUP-TST-1 - Test Logistics GmbH")
