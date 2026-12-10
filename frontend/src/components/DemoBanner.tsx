import React from 'react';

export const DemoBanner: React.FC<{ label?: string }> = ({ label = 'DEMONSTRATION DATA PREVIEW' }) => (
  <div className="inline-flex items-center gap-2 border border-[#E6A34A]/50 bg-[#E6A34A]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E6A34A]">
    {label}
  </div>
);
