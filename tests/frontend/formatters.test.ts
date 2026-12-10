import { describe, expect, it } from 'vitest';
import { formatCurrencyUSD, formatDelayDays, formatPercent, formatShortDate } from '../../frontend/src/utils/formatters';

describe('formatters', () => {
  it('formats currency, percentage, delay, and short dates', () => {
    expect(formatCurrencyUSD(25000)).toBe('$25,000');
    expect(formatPercent(0.845)).toBe('84.5%');
    expect(formatDelayDays(3.25)).toBe('+3.3d');
    expect(formatShortDate('2026-12-10T10:00:00Z')).toBe('2026-12-10');
    expect(formatShortDate(null)).toBe('Pending');
  });
});
