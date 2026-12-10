import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RiskBadge } from '../../frontend/src/components/RiskBadge';

describe('RiskBadge', () => {
  it('renders custom label when provided', () => {
    render(<RiskBadge level="high" label="Critical Risk" />);
    expect(screen.getByText('Critical Risk')).toBeInTheDocument();
  });
});
