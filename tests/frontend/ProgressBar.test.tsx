import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressBar } from '../../frontend/src/components/ProgressBar';

describe('ProgressBar', () => {
  it('clamps progress values between 0 and 100', () => {
    render(<ProgressBar percent={140} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });
});
