import React from 'react';

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  heightClass?: string;
  children: React.ReactNode;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  heightClass = 'h-64',
  children,
}) => (
  <div className="border border-[#26342E] bg-[#19241F] p-6">
    <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
      {title}
    </h2>
    {subtitle && <p className="mt-1 text-xs text-[#8A928C]">{subtitle}</p>}
    <div className={`mt-4 w-full ${heightClass}`}>{children}</div>
  </div>
);
