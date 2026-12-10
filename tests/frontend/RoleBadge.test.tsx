import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RoleBadge } from '../../frontend/src/components/RoleBadge';

describe('RoleBadge', () => {
  it('renders human readable role display', () => {
    render(<RoleBadge role="procurement_manager" />);
    expect(screen.getByText('Procurement Manager')).toBeInTheDocument();
  });
});
