import React from 'react';

interface SupplyGuardLogoProps {
  theme?: 'dark' | 'light';
  compact?: boolean;
}

export const SupplyGuardLogo: React.FC<SupplyGuardLogoProps> = ({ theme = 'dark', compact = false }) => {
  const textColor = theme === 'dark' ? 'text-[#F3F2EC]' : 'text-[#252B27]';
  const subColor = theme === 'dark' ? 'text-[#89967A]' : 'text-[#8A928C]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 items-center justify-center border border-[#244A3B] bg-[#19241F]">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
          <path d="M3 16L8.5 10.5L13 13.5L21 5.5" stroke="#E6A34A" strokeWidth="2" strokeLinecap="square" />
          <path d="M16 5.5H21V10.5" stroke="#E6A34A" strokeWidth="2" strokeLinecap="square" />
          <path d="M3 19.5H21" stroke="#89967A" strokeWidth="1.5" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <span className={`font-display text-sm font-extrabold tracking-[0.14em] uppercase ${textColor}`}>
            SUPPLYGUARD
          </span>
          <span className={`block text-[9px] font-medium tracking-[0.18em] uppercase ${subColor}`}>
            PREDICTIVE LOGISTICS
          </span>
        </div>
      )}
    </div>
  );
};
