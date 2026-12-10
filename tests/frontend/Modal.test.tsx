import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Modal } from '../../frontend/src/components/Modal';

describe('Modal', () => {
  it('renders title and closes on button click', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Supplier Details">
        <p>Body content</p>
      </Modal>
    );
    expect(screen.getByText('Supplier Details')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
