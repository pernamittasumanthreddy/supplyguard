import React from 'react';

interface ProgressBarProps {
  percent: number;
  delayed?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ percent, delayed = false }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-1.5 w-full bg-[#26342E] overflow-hidden" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <div
        className={`h-full transition-all duration-500 ${delayed ? 'bg-[#D65C54]' : 'bg-[#E6A34A]'}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
