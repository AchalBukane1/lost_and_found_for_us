import { useState } from 'react';
import { Download, Share, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-2xl font-medium transition-all active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[44px] ${
          compact
            ? 'px-3 text-xs bg-white/18 hover:bg-white/25 text-white'
            : 'px-4 text-sm bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white shadow-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl font-medium transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
            compact
              ? 'px-3 text-xs bg-white/18 hover:bg-white/25 text-white'
              : 'px-3.5 text-sm border border-[#CBD5E1] dark:border-slate-700 text-[#334155] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/50 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full sm:max-w-sm bg-white dark:bg-[#151E2A] rounded-t-[28px] sm:rounded-[24px] p-6 pb-safe sheet-shadow animate-sheet-up sm:animate-modal-pop">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#172230] dark:text-slate-100">
                  Add to Home Screen
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="mt-2 text-sm text-[#4E5E72] dark:text-slate-300">
                Install Campus Lost &amp; Found on your iPhone or iPad for fast offline access:
              </p>
              <ol className="mt-4 space-y-3 text-sm text-[#172230] dark:text-slate-200">
                <li className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#EBF1F8] dark:bg-slate-800 flex items-center justify-center shrink-0 text-[#4A6FA5] dark:text-[#7AA2D6]">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>Tap the <strong>Share</strong> button in Safari.</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#FCECE6] dark:bg-slate-800 flex items-center justify-center shrink-0 text-[#C86649] dark:text-[#F0A189]">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>Select <strong>Add to Home Screen</strong>.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[46px] rounded-2xl bg-[#4A6FA5] text-white text-sm font-semibold hover:bg-[#3B5B8A] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
