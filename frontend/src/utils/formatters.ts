export function formatCurrencyUSD(value: number | string): string {
  const num = typeof value === 'string' ? Number(value) : value;
  if (Number.isNaN(num)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatPercent(ratio: number, decimals = 1): string {
  return `${(ratio * 100).toFixed(decimals)}%`;
}

export function formatDelayDays(days: number): string {
  return `+${days.toFixed(1)}d`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'Pending';
  return iso.slice(0, 10);
}
