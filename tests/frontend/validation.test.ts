import { describe, expect, it } from 'vitest';
import { isPositiveNumber, isStrongPassword, isValidEmail } from '../../frontend/src/utils/validation';

describe('validation helpers', () => {
  it('validates email, password length, and positive numbers', () => {
    expect(isValidEmail('ops@supplyguard.io')).toBe(true);
    expect(isValidEmail('invalid')).toBe(false);
    expect(isStrongPassword('12345678')).toBe(true);
    expect(isStrongPassword('short')).toBe(false);
    expect(isPositiveNumber(10)).toBe(true);
    expect(isPositiveNumber(0)).toBe(false);
  });
});
