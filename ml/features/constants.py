"""Domain feature directionality and human-readable display metadata."""

FEATURE_DIRECTION_METADATA = {
    "supplier_on_time_rate": ("Supplier historical on-time rate", "higher_is_better"),
    "supplier_fulfillment_rate": ("Order fulfillment rate", "higher_is_better"),
    "inventory_availability_ratio": ("Inventory buffer ratio", "higher_is_better"),
    "supplier_avg_delay_days": ("Historical average delay", "higher_is_worse"),
    "lead_time_variation": ("Lead-time volatility", "higher_is_worse"),
    "historical_delay_frequency": ("Historical delay frequency", "higher_is_worse"),
    "historical_disruptions_count": ("Past disruption events", "higher_is_worse"),
    "seasonal_demand_index": ("Seasonal demand pressure", "higher_is_worse"),
}
