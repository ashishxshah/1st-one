import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />,
          error: <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0" />,
          warning: <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0" />,
          info: <Info className="w-4 h-4 text-[#A78BFA] shrink-0" />,
        };
        const borderMap = {
          success: 'border-[#34D399]/35',
          error: 'border-[#F87171]/35',
          warning: 'border-[#FBBF24]/35',
          info: 'border-[#A78BFA]/35',
        };
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-[#181823] border ${borderMap[toast.type]} shadow-xl text-sm text-[#F4F4F5]`}
          >
            {iconMap[toast.type]}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 text-[#92929F] hover:text-[#F4F4F5] rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
