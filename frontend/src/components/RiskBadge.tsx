import React from 'react';
import type { RiskLevel } from '../types';

interface RiskBadgeProps {
  level: RiskLevel | string;
  label?: string;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({ level, label }) => {
  const normalized = (level || 'low').toLowerCase();
  const styles =
    normalized === 'high' || normalized === 'critical'
      ? 'border-[#D65C54]/50 bg-[#D65C54]/12 text-[#D65C54]'
      : normalized === 'medium'
      ? 'border-[#E6A34A]/50 bg-[#E6A34A]/12 text-[#E6A34A]'
      : 'border-[#244A3B]/45 bg-[#244A3B]/15 text-[#89967A]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] tabular-nums ${styles}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          normalized === 'high' || normalized === 'critical'
            ? 'bg-[#D65C54]'
            : normalized === 'medium'
            ? 'bg-[#E6A34A]'
            : 'bg-[#89967A]'
        }`}
      />
      {label || normalized}
    </span>
  );
};
