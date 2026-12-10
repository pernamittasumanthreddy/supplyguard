import { describe, expect, it } from 'vitest';
import { classifyRiskScore, getRiskLabel } from '../../frontend/src/utils/riskHelpers';

describe('riskHelpers', () => {
  it('maps probabilities to documented risk tiers', () => {
    expect(classifyRiskScore(0.15)).toBe('low');
    expect(classifyRiskScore(0.45)).toBe('medium');
    expect(classifyRiskScore(0.75)).toBe('high');
    expect(getRiskLabel('high')).toBe('High Risk');
  });
});
