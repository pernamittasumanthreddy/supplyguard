"""Management command to verify DB connectivity, ML manifest, and core counts."""

from django.core.management.base import BaseCommand

from common.health import check_database_connection, check_ml_manifest_ready
from suppliers.models import Supplier
from procurement.models import PurchaseOrder


class Command(BaseCommand):
    help = "Verify SupplyGuard database and ML readiness."

    def handle(self, *args, **options):
        db_ok = check_database_connection()
        ml_ok = check_ml_manifest_ready()
        self.stdout.write(
            f"DB={db_ok} ML_MANIFEST={ml_ok} SUPPLIERS={Supplier.objects.count()} ORDERS={PurchaseOrder.objects.count()}"
        )
