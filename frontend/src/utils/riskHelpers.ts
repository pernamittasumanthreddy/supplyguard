import type { RiskLevel } from '../types';

export const RISK_COLORS: Record<RiskLevel, string> = {
  low: '#89967A',
  medium: '#E6A34A',
  high: '#D65C54',
};

export function classifyRiskScore(probability: number): RiskLevel {
  if (probability >= 0.65) return 'high';
  if (probability >= 0.30) return 'medium';
  return 'low';
}

export function getRiskLabel(level: RiskLevel): string {
  if (level === 'high') return 'High Risk';
  if (level === 'medium') return 'Medium Risk';
  return 'Low Risk';
}
