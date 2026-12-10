export const ORDER_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  delayed: 'Delayed',
  cancelled: 'Cancelled',
};

export const SHIPMENT_STATUS_LABELS: Record<string, string> = {
  preparing: 'Preparing',
  in_transit: 'In Transit',
  customs_clearance: 'Customs Clearance',
  out_for_delivery: 'Out for Delivery',
  delayed: 'Delayed',
  delivered: 'Delivered',
};

export function formatStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status] || SHIPMENT_STATUS_LABELS[status] || status.replace(/_/g, ' ');
}
