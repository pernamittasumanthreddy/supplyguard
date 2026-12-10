import { describe, expect, it } from 'vitest';
import { formatStatusLabel } from '../../frontend/src/utils/statusLabels';

describe('statusLabels', () => {
  it('formats order and shipment statuses cleanly', () => {
    expect(formatStatusLabel('in_transit')).toBe('In Transit');
    expect(formatStatusLabel('confirmed')).toBe('Confirmed');
  });
});
