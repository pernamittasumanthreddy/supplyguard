import React from 'react';
import { Info } from 'lucide-react';

export const InfoBanner: React.FC<{ title: string; message: string }> = ({ title, message }) => (
  <div className="flex items-start gap-3 border border-[#244A3B] bg-[#19241F] p-4 text-xs text-[#F3F2EC]">
    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E6A34A]" />
    <div>
      <p className="font-bold uppercase tracking-wider text-[#E6A34A]">{title}</p>
      <p className="mt-1 text-[#8A928C]">{message}</p>
    </div>
  </div>
);
