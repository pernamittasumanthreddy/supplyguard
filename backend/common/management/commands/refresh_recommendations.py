"""Management command to re-evaluate recommendations and risk alerts."""

from django.core.management.base import BaseCommand

from predictions.services import generate_recommendations_from_database


class Command(BaseCommand):
    help = "Run explainable rules + ML checks to generate recommendations and shortage alerts."

    def handle(self, *args, **options):
        stats = generate_recommendations_from_database()
        self.stdout.write(self.style.SUCCESS(f"Refresh complete: {stats}"))
