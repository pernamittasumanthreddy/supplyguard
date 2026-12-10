import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EmptyState, ErrorState, LoadingState } from '../../frontend/src/components/StatusViews';

describe('StatusViews', () => {
  it('renders loading, empty, and retryable error states', () => {
    const { rerender } = render(<LoadingState label="Loading items" />);
    expect(screen.getByText('Loading items')).toBeInTheDocument();

    rerender(<EmptyState title="Empty" description="Nothing found" />);
    expect(screen.getByText('Nothing found')).toBeInTheDocument();

    const onRetry = vi.fn();
    rerender(<ErrorState message="Network failure" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
