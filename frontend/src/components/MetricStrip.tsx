import React from 'react';

export interface MetricItem {
  label: string;
  value: string | number;
  toneClass?: string;
}

export const MetricStrip: React.FC<{ items: MetricItem[]; theme?: 'dark' | 'light' }> = ({
  items,
  theme = 'dark',
}) => {
  const isDark = theme === 'dark';
  return (
    <div
      className={`grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x border tabular-nums ${
        isDark
          ? 'divide-[#26342E] border-[#26342E] bg-[#19241F]'
          : 'divide-[#DCDAD0] border-[#DCDAD0] bg-white'
      }`}
      style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 6)}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <div key={item.label} className="p-5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A928C]">{item.label}</span>
          <p className={`mt-2 font-display text-2xl font-extrabold ${item.toneClass || ''}`}>{item.value}</p>
        </div>
      ))}
    </div>
  );
};
