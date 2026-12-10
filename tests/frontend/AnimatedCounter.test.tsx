import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { AnimatedCounter } from '../../frontend/src/components/AnimatedCounter';

describe('AnimatedCounter', () => {
  it('renders formatted prefix and suffix', () => {
    const { container } = render(<AnimatedCounter value={42} prefix="$" suffix="k" />);
    expect(container.textContent).toContain('$');
    expect(container.textContent).toContain('k');
  });
});
