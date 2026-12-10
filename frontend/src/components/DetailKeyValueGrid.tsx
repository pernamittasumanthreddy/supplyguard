import React from 'react';

export const DetailKeyValueGrid: React.FC<{
  entries: Array<{ label: string; value: string | number }>;
}> = ({ entries }) => (
  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
    {entries.map((item) => (
      <div key={item.label} className="bg-[#F3F2EC] p-3">
        <span className="text-[10px] font-semibold uppercase text-[#8A928C]">{item.label}</span>
        <p className="mt-1 font-display text-sm font-bold text-[#252B27]">{item.value}</p>
      </div>
    ))}
  </div>
);
