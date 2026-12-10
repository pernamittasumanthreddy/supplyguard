import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDebounce } from '../../frontend/src/hooks/useDebounce';

describe('useDebounce', () => {
  it('returns initial value synchronously', () => {
    const { result } = renderHook(() => useDebounce('steel', 200));
    expect(result.current).toBe('steel');
  });
});
