"""FilterSet for Notification inbox queries."""

import django_filters

from notifications.models import Notification


class NotificationFilter(django_filters.FilterSet):
    class Meta:
        model = Notification
        fields = ["is_read", "priority", "entity_type"]
