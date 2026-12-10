import React from 'react';

export interface TimelineEntry {
  id: string | number;
  title: string;
  subtitle?: string;
  timestamp: string;
  detail?: string;
}

export const TimelineList: React.FC<{ entries: TimelineEntry[] }> = ({ entries }) => (
  <div className="space-y-4 border-l-2 border-[#26342E] pl-5">
    {entries.map((item) => (
      <div key={item.id} className="relative text-xs">
        <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-[#E6A34A]" />
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[#F3F2EC]">{item.title}</span>
          <span className="font-mono text-[11px] text-[#8A928C]">{item.timestamp}</span>
        </div>
        {item.subtitle && <p className="mt-0.5 text-[#89967A]">{item.subtitle}</p>}
        {item.detail && <p className="mt-1 text-[#8A928C]">{item.detail}</p>}
      </div>
    ))}
  </div>
);
