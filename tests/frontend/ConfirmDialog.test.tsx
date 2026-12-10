import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ConfirmDialog } from '../../frontend/src/components/ConfirmDialog';

describe('ConfirmDialog', () => {
  it('invokes onConfirm when confirmed', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        onClose={vi.fn()}
        onConfirm={onConfirm}
        title="Delete Order"
        message="Confirm deletion?"
        confirmLabel="Confirm Delete"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
