import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed left-3 right-3 sm:left-auto sm:right-5 bottom-[calc(5.2rem+env(safe-area-inset-bottom))] md:bottom-5 z-[60] flex flex-col gap-2 sm:w-[340px] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const style =
          t.tone === 'success'
            ? 'bg-[#1D5E43] text-white'
            : t.tone === 'error'
              ? 'bg-[#992B2B] text-white'
              : t.tone === 'warning'
                ? 'bg-[#9A5B06] text-white'
                : 'bg-[#1D2D40] text-white';

        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'error' || t.tone === 'warning'
              ? AlertCircle
              : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl animate-toast-in ${style}`}
          >
            <Icon className="w-4 h-4 shrink-0 opacity-95" />
            <span className="flex-1 leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss message"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
