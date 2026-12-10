import React from 'react';

export const SectionEyebrow: React.FC<{ text: string; accent?: 'amber' | 'olive' | 'forest' }> = ({
  text,
  accent = 'amber',
}) => {
  const color =
    accent === 'forest' ? 'text-[#244A3B]' : accent === 'olive' ? 'text-[#89967A]' : 'text-[#E6A34A]';
  return <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${color}`}>{text}</p>;
};
