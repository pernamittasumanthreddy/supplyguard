import React from 'react';

export const PrintHeader: React.FC<{ title: string; generatedAt?: string }> = ({
  title,
  generatedAt = new Date().toISOString().slice(0, 10),
}) => (
  <div className="hidden print:block border-b border-[#252B27] pb-3 mb-6">
    <p className="text-[10px] font-bold uppercase tracking-[0.2em]">SUPPLYGUARD ANALYTICS REPORT</p>
    <h1 className="font-display text-2xl font-bold">{title}</h1>
    <p className="text-xs text-[#8A928C]">Generated: {generatedAt}</p>
  </div>
);
