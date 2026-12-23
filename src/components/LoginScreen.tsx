import { useState } from 'react';
import { ArrowRight, KeyRound, Lock, Shield, FileSpreadsheet, LogOut } from 'lucide-react';
import type { BackendMode, SheetMetadata } from '../types';
import { isAdminAlias, isValidStudentId, normalizeStudentId } from '../utils/helpers';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';

interface LoginScreenProps {
  mode: BackendMode;
  isDark: boolean;
  onToggleTheme: () => void;
  connectedSheet: SheetMetadata | null;
  onChangeSheet?: () => void;
  onGoogleSignOut?: () => void;
  onStudentLogin: (studentId: string) => Promise<{ isAdmin: boolean }>;
  onAdminLogin: (password: string) => Promise<void>;
  initialAdminMode?: boolean;
  pendingItemNotice?: boolean;
}

export function LoginScreen({
  mode,
  isDark,
  onToggleTheme,
  connectedSheet,
  onChangeSheet,
  onGoogleSignOut,
  onStudentLogin,
  onAdminLogin,
  initialAdminMode = false,
  pendingItemNotice = false,
}: LoginScreenProps) {
  const [btId, setBtId] = useState('');
  const [adminStep, setAdminStep] = useState(initialAdminMode);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const sid = normalizeStudentId(btId);
    if (!sid) {
      setError('Enter your campus BT ID (for example 24BT0076).');
      return;
    }
    if (isAdminAlias(sid)) {
      if (mode === 'workspace') {
        setBusy(true);
        try {
          await onAdminLogin('');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not open admin panel.');
        } finally {
          setBusy(false);
        }
        return;
      }
      setAdminStep(true);
      return;
    }
    if (!isValidStudentId(sid)) {
      setError('Enter a valid BT ID (24BT, 25BT, or 26BT followed by 3–4 digits, not all zeros).');
      return;
    }

    setBusy(true);
    try {
      const res = await onStudentLogin(sid);
      if (res.isAdmin) {
        if (mode === 'workspace') {
          await onAdminLogin('');
        } else {
          setAdminStep(true);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminClick = async () => {
    setError(null);
    if (mode === 'workspace') {
      setBusy(true);
      try {
        await onAdminLogin('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not open admin panel.');
      } finally {
        setBusy(false);
      }
      return;
    }
    setAdminStep(true);
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError('Enter the admin password.');
      return;
    }
    setBusy(true);
    try {
      await onAdminLogin(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wrong password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F6F8FA] dark:bg-[#0D131B] text-[#172230] dark:text-slate-100">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-safe py-4 flex items-center justify-between gap-3">
        <BrandMark compact />
        <div className="flex items-center gap-2">
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          {onGoogleSignOut && (
            <button
              type="button"
              onClick={onGoogleSignOut}
              className="min-h-[44px] px-3 rounded-2xl text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-[28px] bg-white dark:bg-[#151E2A] p-6 sm:p-8 card-soft space-y-6 animate-modal-pop">
          <div className="flex flex-col items-center text-center space-y-3">
            <BrandMark />
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-[#172230] dark:text-white">
                {adminStep ? 'Admin sign in' : 'Student sign in'}
              </h1>
              <p className="text-sm text-[#5A6B80] dark:text-slate-400">
                {adminStep
                  ? 'Enter the administrator password to moderate campus listings.'
                  : pendingItemNotice
                    ? 'Sign in with your BT ID to view the shared item.'
                    : 'Enter your campus BT ID to browse, report, and match items.'}
              </p>
            </div>
          </div>

          {connectedSheet && onChangeSheet && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0 text-[#475569] dark:text-slate-300">
                <FileSpreadsheet className="w-4 h-4 text-[#4A6FA5] dark:text-[#7AA2D6] shrink-0" />
                <span className="truncate font-medium">{connectedSheet.title}</span>
              </div>
              <button
                type="button"
                onClick={onChangeSheet}
                className="text-[#4A6FA5] dark:text-[#7AA2D6] font-semibold hover:underline whitespace-nowrap shrink-0 min-h-[32px] px-1"
              >
                Change
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {!adminStep ? (
            <form onSubmit={handleBtSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="bt-id-input"
                  className="block text-sm font-medium text-[#334155] dark:text-slate-200"
                >
                  Campus BT ID
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="bt-id-input"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="characters"
                    placeholder="24BT0076"
                    value={btId}
                    onChange={(e) => {
                      setBtId(e.target.value);
                      if (error) setError(null);
                    }}
                    className="w-full min-h-[50px] pl-11 pr-4 rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white text-base font-medium tracking-wide placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                  />
                </div>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Spaces and letter case are ignored. Your BT ID is never shown publicly.
                </p>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[50px] rounded-2xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60"
              >
                <span>{busy ? 'Checking...' : 'Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleAdminClick}
                disabled={busy}
                className="w-full min-h-[44px] rounded-2xl text-sm font-medium text-[#5A6B80] dark:text-slate-400 hover:text-[#4A6FA5] dark:hover:text-[#7AA2D6] hover:bg-slate-50 dark:hover:bg-slate-800/60 inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Shield className="w-4 h-4" />
                <span>Signing in as admin?</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password-input"
                  className="block text-sm font-medium text-[#334155] dark:text-slate-200"
                >
                  Admin password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password-input"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    className="w-full min-h-[50px] pl-11 pr-4 rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white text-base focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[50px] rounded-2xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60"
              >
                <Shield className="w-4 h-4" />
                <span>{busy ? 'Opening panel...' : 'Open Admin Panel'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAdminStep(false);
                  setPassword('');
                  setError(null);
                }}
                className="w-full min-h-[44px] rounded-2xl text-sm font-medium text-[#5A6B80] dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                Back to student sign in
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
