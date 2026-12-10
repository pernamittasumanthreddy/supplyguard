import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MetricStrip } from '../../frontend/src/components/MetricStrip';

describe('MetricStrip', () => {
  it('renders all metric items', () => {
    render(
      <MetricStrip
        items={[
          { label: 'Active Suppliers', value: 8 },
          { label: 'Delayed Shipments', value: 2 },
        ]}
      />
    );
    expect(screen.getByText('Active Suppliers')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
  });
});
