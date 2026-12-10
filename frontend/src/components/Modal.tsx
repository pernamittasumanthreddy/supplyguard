import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  theme?: 'dark' | 'light';
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  theme = 'light',
  maxWidthClass = 'max-w-2xl',
  children,
}) => {
  const isDark = theme === 'dark';
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#101916]/75"
          />
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto border ${
              isDark
                ? 'border-[#26342E] bg-[#19241F] text-[#F3F2EC]'
                : 'border-[#DCDAD0] bg-[#FFFFFF] text-[#252B27]'
            }`}
          >
            <div
              className={`flex items-start justify-between border-b px-6 py-4 ${
                isDark ? 'border-[#26342E]' : 'border-[#DCDAD0]'
              }`}
            >
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight">{title}</h3>
                {subtitle && (
                  <p className={`mt-0.5 text-xs ${isDark ? 'text-[#8A928C]' : 'text-[#8A928C]'}`}>{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className={`p-1.5 transition-colors ${
                  isDark ? 'text-[#8A928C] hover:text-white' : 'text-[#8A928C] hover:text-[#252B27]'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
