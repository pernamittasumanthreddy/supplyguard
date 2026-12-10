import React from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  theme?: 'dark' | 'light';
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ eyebrow, title, theme = 'dark', actions }) => {
  const isDark = theme === 'dark';
  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-4 border-b pb-5 ${
        isDark ? 'border-[#26342E]' : 'border-[#DCDAD0]'
      }`}
    >
      <div>
        <p
          className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
            isDark ? 'text-[#89967A]' : 'text-[#244A3B]'
          }`}
        >
          {eyebrow}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
};
