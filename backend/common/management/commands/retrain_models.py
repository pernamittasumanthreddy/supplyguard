"""Management command to retrain SupplyGuard ML models and sync ModelVersion."""

from django.core.management.base import BaseCommand

from ml.training.train_models import train_all_models
from predictions.services import sync_active_model_version


class Command(BaseCommand):
    help = "Retrain SupplyGuard ML models and register the active ModelVersion."

    def add_arguments(self, parser):
        parser.add_argument("--version", type=str, default=None)

    def handle(self, *args, **options):
        manifest = train_all_models(version=options["version"])
        mv = sync_active_model_version()
        self.stdout.write(self.style.SUCCESS(f"Retrained ML bundle {manifest['version']} (DB synced: {bool(mv)})"))
