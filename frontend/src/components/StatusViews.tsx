import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export const LoadingState: React.FC<{ label?: string; dark?: boolean }> = ({
  label = 'Loading operational telemetry...',
  dark = false,
}) => (
  <div
    className={`flex min-h-[240px] flex-col items-center justify-center border p-10 ${
      dark ? 'border-[#26342E] bg-[#19241F] text-[#8A928C]' : 'border-[#DCDAD0] bg-white text-[#8A928C]'
    }`}
  >
    <div className="h-6 w-6 animate-spin border-2 border-[#E6A34A] border-t-transparent" />
    <p className="mt-3 text-xs font-medium uppercase tracking-[0.12em]">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
  dark?: boolean;
}> = ({ title, description, action, dark = false }) => (
  <div
    className={`flex flex-col items-center justify-center border p-10 text-center ${
      dark ? 'border-[#26342E] bg-[#19241F] text-[#F3F2EC]' : 'border-[#DCDAD0] bg-white text-[#252B27]'
    }`}
  >
    <Inbox className="h-8 w-8 text-[#8A928C]" />
    <h4 className="mt-3 font-display text-base font-semibold">{title}</h4>
    <p className="mt-1 max-w-md text-xs text-[#8A928C]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
  dark?: boolean;
}> = ({ message, onRetry, dark = false }) => (
  <div
    className={`flex flex-col items-center justify-center border border-[#D65C54]/40 p-8 text-center ${
      dark ? 'bg-[#19241F] text-[#F3F2EC]' : 'bg-white text-[#252B27]'
    }`}
  >
    <AlertCircle className="h-7 w-7 text-[#D65C54]" />
    <p className="mt-2 text-sm font-medium">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 border border-[#D65C54]/50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#D65C54] hover:bg-[#D65C54]/10"
      >
        <RefreshCw className="h-3.5 w-3.5" /> Retry
      </button>
    )}
  </div>
);
