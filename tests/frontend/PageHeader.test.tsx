import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PageHeader } from '../../frontend/src/components/PageHeader';

describe('PageHeader', () => {
  it('displays eyebrow and title', () => {
    render(<PageHeader eyebrow="PROCUREMENT" title="Purchase Orders" />);
    expect(screen.getByText('PROCUREMENT')).toBeInTheDocument();
    expect(screen.getByText('Purchase Orders')).toBeInTheDocument();
  });
});
