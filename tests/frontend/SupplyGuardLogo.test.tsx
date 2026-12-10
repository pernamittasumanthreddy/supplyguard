import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SupplyGuardLogo } from '../../frontend/src/components/SupplyGuardLogo';

describe('SupplyGuardLogo', () => {
  it('renders brand title unless compact is set', () => {
    const { rerender } = render(<SupplyGuardLogo />);
    expect(screen.getByText('SUPPLYGUARD')).toBeInTheDocument();

    rerender(<SupplyGuardLogo compact />);
    expect(screen.queryByText('SUPPLYGUARD')).not.toBeInTheDocument();
  });
});
