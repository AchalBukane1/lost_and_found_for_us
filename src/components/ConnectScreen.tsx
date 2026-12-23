import { useState } from 'react';
import {
  FileSpreadsheet,
  FolderOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  ArrowRight,
  LogOut,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import type { SheetMetadata } from '../types';
import { parseSpreadsheetId } from '../utils/helpers';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';
import { PWAInstallButton } from './PWAInstallButton';

interface ConnectScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  isSignedIn: boolean;
  userEmail?: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  // Sheet picker state (shown right after Google Sign-In when no sheet is connected yet)
  sheets: SheetMetadata[];
  loadingSheets: boolean;
  sheetError: string | null;
  onRefreshSheets: () => void;
  onCreateSheet: (title: string) => Promise<void>;
  onSelectSheet: (sheet: SheetMetadata) => void;
  onConnectById: (spreadsheetId: string) => Promise<void>;
  // Optional Apps Script fallback notice if VITE_API_URL is configured
  hasAppsScriptUrl: boolean;
  onUseAppsScript: () => void;
}

export function ConnectScreen({
  isDark,
  onToggleTheme,
  isSignedIn,
  userEmail,
  isSigningIn,
  authNotice,
  onGoogleSignIn,
  onGoogleSignOut,
  sheets,
  loadingSheets,
  sheetError,
  onRefreshSheets,
  onCreateSheet,
  onSelectSheet,
  onConnectById,
  hasAppsScriptUrl,
  onUseAppsScript,
}: ConnectScreenProps) {
  const [newTitle, setNewTitle] = useState('Campus Lost & Found Data');
  const [sheetInput, setSheetInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim() || 'Campus Lost & Found Data';
    setCreating(true);
    setLocalError(null);
    try {
      await onCreateSheet(title);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not create spreadsheet.');
    } finally {
      setCreating(false);
    }
  };

  const handleConnectInput = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseSpreadsheetId(sheetInput);
    if (!id) {
      setLocalError('Paste a valid Google Sheets link or spreadsheet ID.');
      return;
    }
    setConnecting(true);
    setLocalError(null);
    try {
      await onConnectById(id);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not connect to that spreadsheet.');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F6F8FA] dark:bg-[#0D131B] text-[#172230] dark:text-slate-100">
      {/* Top minimal bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe py-4 flex items-center justify-between gap-4">
        <BrandMark compact />
        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          {isSignedIn && (
            <button
              type="button"
              onClick={onGoogleSignOut}
              className="min-h-[44px] px-3.5 rounded-2xl text-sm font-medium text-[#475569] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
        {!isSignedIn ? (
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Editorial intro */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A6FA5] dark:text-[#7AA2D6] tracking-wide">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Google Sheets &amp; Google Drive Powered</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-balance text-[#172230] dark:text-white">
                Reunite lost campus items faster.
              </h1>
              <p className="text-[15px] sm:text-base leading-relaxed text-[#4E5E72] dark:text-slate-300 max-w-lg">
                Connect your Google account to store lost-and-found listings and comments in Google Sheets, keep item photos organized in Google Drive, and browse offline anywhere on campus.
              </p>

              <div className="pt-2 space-y-3 text-sm text-[#334155] dark:text-slate-300">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#2E8B63] dark:text-[#4BC18B] shrink-0 mt-0.5" />
                  <span>Reads and updates only the spreadsheet &amp; item photos you connect.</span>
                </div>
                <div className="flex items-start gap-3">
                  <WifiOff className="w-5 h-5 text-[#4A6FA5] dark:text-[#7AA2D6] shrink-0 mt-0.5" />
                  <span>Works offline with cached listings and automatic background sync.</span>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#C86649] dark:text-[#F0A189] shrink-0 mt-0.5" />
                  <span>Full light and dark theme, installable on iOS and Android.</span>
                </div>
              </div>
            </div>

            {/* Connect card */}
            <div className="lg:col-span-6">
              <div className="rounded-[28px] bg-white dark:bg-[#151E2A] p-6 sm:p-8 card-soft space-y-6">
                <div className="space-y-1.5">
                  <h2 className="text-xl font-semibold text-[#172230] dark:text-white">
                    Connect Google Workspace
                  </h2>
                  <p className="text-sm text-[#5A6B80] dark:text-slate-400">
                    Sign in to access Google Sheets records and Google Drive photo uploads.
                  </p>
                </div>

                {authNotice && (
                  <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
                    {authNotice}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button w-full gap-3"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-5 h-5 shrink-0"
                    aria-hidden="true"
                  >
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>

                {hasAppsScriptUrl && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                    <button
                      type="button"
                      onClick={onUseAppsScript}
                      className="min-h-[44px] text-sm font-medium text-[#4A6FA5] dark:text-[#7AA2D6] hover:underline inline-flex items-center gap-1.5"
                    >
                      <span>Or continue with campus BT ID endpoint</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                  Your access token stays strictly in memory for this session and is cleared automatically when you sign out.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Post-Google Sign-In: Select or create the Google Sheet */
          <div className="w-full max-w-2xl rounded-[28px] bg-white dark:bg-[#151E2A] p-6 sm:p-8 card-soft space-y-6 animate-modal-pop">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-[#172230] dark:text-white">
                  Choose your Google Sheet
                </h1>
                <p className="mt-1 text-sm text-[#5A6B80] dark:text-slate-400">
                  Signed in as <span className="font-medium text-[#172230] dark:text-slate-200">{userEmail}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onRefreshSheets}
                disabled={loadingSheets}
                className="min-h-[44px] px-3.5 rounded-2xl text-sm font-medium bg-slate-100 dark:bg-slate-800 text-[#334155] dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-2 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loadingSheets ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {(sheetError || localError) && (
              <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
                {localError || sheetError}
              </div>
            )}

            {/* Create new sheet */}
            <form onSubmit={handleCreate} className="space-y-3">
              <label className="block text-sm font-semibold text-[#172230] dark:text-slate-100">
                Create a new Lost &amp; Found Sheet
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Campus Lost & Found Data"
                  className="flex-1 min-h-[48px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] text-[#172230] dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                />
                <button
                  type="submit"
                  disabled={creating}
                  className="min-h-[48px] px-5 rounded-2xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{creating ? 'Creating...' : 'Create Sheet'}</span>
                </button>
              </div>
            </form>

            {/* Paste existing Sheet URL or ID */}
            <form onSubmit={handleConnectInput} className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-sm font-semibold text-[#172230] dark:text-slate-100">
                Connect by Google Sheets link or ID
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 min-h-[48px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] text-[#172230] dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                />
                <button
                  type="submit"
                  disabled={connecting}
                  className="min-h-[48px] px-5 rounded-2xl bg-[#E88D72] hover:bg-[#D67558] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>{connecting ? 'Connecting...' : 'Connect'}</span>
                </button>
              </div>
            </form>

            {/* Existing app-accessible sheets list */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-[#172230] dark:text-slate-100">
                Your available Google Sheets
              </h2>
              {loadingSheets ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : sheets.length === 0 ? (
                <p className="text-sm text-[#5A6B80] dark:text-slate-400 py-3">
                  No sheets created or shared with this app yet. Create one above to get started.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sheets.map((s) => (
                    <div key={s.spreadsheetId} className="flex items-center justify-between gap-3 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectSheet(s)}
                        className="flex-1 flex items-center gap-3 text-left min-h-[44px] group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#EBF1F8] dark:bg-slate-800 text-[#4A6FA5] dark:text-[#7AA2D6] flex items-center justify-center shrink-0">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172230] dark:text-white truncate group-hover:text-[#4A6FA5] dark:group-hover:text-[#7AA2D6] transition-colors">
                            {s.title}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                            {s.spreadsheetId}
                          </p>
                        </div>
                      </button>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${s.title} in Google Sheets`}
                        className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-[#4A6FA5] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
