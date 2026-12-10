import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  busy = false,
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-[#D65C54]/40 bg-[#D65C54]/10 text-[#D65C54]">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <p className="text-sm leading-relaxed text-[#252B27]">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-3 border-t border-[#DCDAD0] pt-4">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="border border-[#DCDAD0] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#252B27] hover:bg-[#F3F2EC]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="bg-[#D65C54] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#c04c44] disabled:opacity-50"
        >
          {busy ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
