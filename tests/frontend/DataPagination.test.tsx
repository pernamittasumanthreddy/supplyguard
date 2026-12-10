import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DataPagination } from '../../frontend/src/components/DataPagination';

describe('DataPagination', () => {
  it('disables Previous on page 1 and advances on Next', () => {
    const onChange = vi.fn();
    render(<DataPagination page={1} pageSize={20} totalCount={45} visibleCount={20} onPageChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});
