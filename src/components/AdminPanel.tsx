import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Flag,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { ConfirmRequest, ItemStatus, ItemType, LostFoundItem, SheetMetadata } from '../types';
import { copyToClipboard, exportItemsToCsv, formatDisplayDate, timeAgo } from '../utils/helpers';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';
import { ItemMedia } from './ItemMedia';

type StatFilter = 'total' | 'reported' | 'open' | 'returned' | 'hidden' | 'comments';
type SortMode = 'reported' | 'newest' | 'oldest' | 'comments';

interface AdminPanelProps {
  items: LostFoundItem[];
  loading: boolean;
  error: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  connectedSheet: SheetMetadata | null;
  onRefresh: () => void;
  onUpdateStatus: (item: LostFoundItem, status: ItemStatus) => Promise<void>;
  onDeleteItem: (item: LostFoundItem) => Promise<void>;
  onDeleteComment: (commentId: string, itemTitle: string) => Promise<void>;
  onConfirm: (req: ConfirmRequest) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  onZoom: (src: string, title: string) => void;
  onLogout: () => void;
}

export function AdminPanel({
  items,
  loading,
  error,
  isDark,
  onToggleTheme,
  connectedSheet,
  onRefresh,
  onUpdateStatus,
  onDeleteItem,
  onDeleteComment,
  onConfirm,
  onNotify,
  onZoom,
  onLogout,
}: AdminPanelProps) {
  const [statFilter, setStatFilter] = useState<StatFilter>('total');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [sortMode, setSortMode] = useState<SortMode>('reported');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const stats = useMemo(() => {
    const reported = items.filter((i) => (i.flags || 0) > 0).length;
    const open = items.filter((i) => i.status === 'open').length;
    const returned = items.filter((i) => i.status === 'returned').length;
    const hidden = items.filter((i) => i.status === 'hidden').length;
    const comments = items.reduce((acc, i) => acc + i.comments.length, 0);
    return { total: items.length, reported, open, returned, hidden, comments };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statFilter === 'reported' && !(item.flags && item.flags > 0)) return false;
      if (statFilter === 'open' && item.status !== 'open') return false;
      if (statFilter === 'returned' && item.status !== 'returned') return false;
      if (statFilter === 'hidden' && item.status !== 'hidden') return false;
      if (statFilter === 'comments' && item.comments.length === 0) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q) {
        const hay = [
          item.title,
          item.description,
          item.location,
          item.category,
          item.name,
          item.email,
          item.studentId || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'reported') {
        const diff = (b.flags || 0) - (a.flags || 0);
        if (diff !== 0) return diff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortMode === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortMode === 'comments') {
        return b.comments.length - a.comments.length;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, statFilter, typeFilter, search, sortMode]);

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      onNotify(`Copied ${value}`, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } else {
      onNotify('Could not copy to clipboard', 'error');
    }
  };

  const statCards: Array<{ key: StatFilter; label: string; value: number; accent: string }> = [
    { key: 'total', label: 'Total', value: stats.total, accent: 'text-[#4A6FA5] dark:text-[#7AA2D6]' },
    { key: 'reported', label: 'Reported', value: stats.reported, accent: 'text-[#C94A4A] dark:text-red-400' },
    { key: 'open', label: 'Open', value: stats.open, accent: 'text-[#3B5B8A] dark:text-sky-300' },
    { key: 'returned', label: 'Returned', value: stats.returned, accent: 'text-[#2E8B63] dark:text-[#4BC18B]' },
    { key: 'hidden', label: 'Hidden', value: stats.hidden, accent: 'text-[#64748B] dark:text-slate-400' },
    { key: 'comments', label: 'Comments', value: stats.comments, accent: 'text-[#C86649] dark:text-[#F0A189]' },
  ];

  return (
    <div className="min-h-dvh bg-[#F6F8FA] dark:bg-[#0D131B] text-[#172230] dark:text-slate-100">
      {/* Top admin bar */}
      <header className="sticky top-0 z-30 glass-bar border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark compact />
            <span className="hidden sm:inline text-sm font-semibold text-[#5A6B80] dark:text-slate-400 whitespace-nowrap">
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {connectedSheet && (
              <a
                href={connectedSheet.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Open Google Sheet"
                className="min-h-[44px] px-3 rounded-2xl text-xs font-semibold text-[#4A6FA5] dark:text-[#7AA2D6] hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden md:inline">Sheet</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => exportItemsToCsv(filtered)}
              className="min-h-[44px] px-3.5 rounded-2xl text-xs font-semibold bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">CSV</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh admin list"
              className="min-w-[44px] min-h-[44px] rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="min-h-[44px] px-3 rounded-2xl text-xs font-semibold text-[#475569] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-12">
        {/* Clickable stat cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {statCards.map((c) => {
            const active = statFilter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setStatFilter(c.key)}
                className={`rounded-[20px] p-4 text-left transition-all min-h-[84px] ${
                  active
                    ? 'bg-white dark:bg-[#1C2736] ring-2 ring-[#4A6FA5] dark:ring-[#7AA2D6] card-soft'
                    : 'bg-white dark:bg-[#151E2A] hover:bg-slate-50 dark:hover:bg-[#1B2635] card-soft'
                }`}
              >
                <p className="text-xs font-medium text-[#5A6B80] dark:text-slate-400">{c.label}</p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${c.accent}`}>{c.value}</p>
              </button>
            );
          })}
        </section>

        {/* Search & filter controls */}
        <section className="rounded-[24px] bg-white dark:bg-[#151E2A] p-4 card-soft flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Search title, email, location, or student ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-sm text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#F0F4F8] dark:bg-[#0D131B]">
              {(['all', 'lost', 'found'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-white dark:bg-[#1C2736] text-[#172230] dark:text-white shadow-sm'
                      : 'text-[#5A6B80] dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort items"
              className="min-h-[46px] rounded-2xl px-3.5 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            >
              <option value="reported">Reported first</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="comments">Most commented</option>
            </select>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span>{error}</span>
            <button type="button" onClick={onRefresh} className="font-semibold underline whitespace-nowrap">
              Retry
            </button>
          </div>
        )}

        {/* List */}
        {loading && items.length === 0 ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 rounded-[24px] bg-white dark:bg-[#151E2A] animate-pulse card-soft" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[24px] bg-white dark:bg-[#151E2A] p-12 text-center card-soft">
            <p className="text-base font-semibold text-[#172230] dark:text-white">
              No matching records
            </p>
            <p className="mt-1 text-sm text-[#5A6B80] dark:text-slate-400">
              Try clearing your search or choosing another status filter.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const sid = item.studentId || 'Unknown';
              const flagCount = item.flags || 0;
              return (
                <article
                  key={item.id}
                  className="rounded-[24px] bg-white dark:bg-[#151E2A] p-4 sm:p-5 card-soft space-y-4"
                >
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="w-full md:w-44 aspect-[16/10] md:aspect-[4/3] rounded-2xl overflow-hidden shrink-0">
                      <ItemMedia
                        src={item.photo}
                        alt={item.title}
                        category={item.category}
                        type={item.type}
                        className="w-full h-full"
                        onClick={item.photo ? () => onZoom(item.photo, item.title) : undefined}
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${
                              item.type === 'lost' ? 'bg-[#4A6FA5]' : 'bg-[#D97457]'
                            }`}
                          >
                            {item.type === 'lost' ? 'Lost' : 'Found'}
                          </span>
                          <span className="text-xs font-medium text-[#5A6B80] dark:text-slate-400 tabular-nums">
                            {item.category} · {item.location} · {formatDisplayDate(item.date)}
                          </span>
                          {flagCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 tabular-nums">
                              <Flag className="w-3.5 h-3.5" />
                              <span>{flagCount} flag{flagCount === 1 ? '' : 's'}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Change status for ${item.title}`}
                            value={item.status}
                            onChange={(e) => {
                              const next = e.target.value as ItemStatus;
                              if (next === item.status) return;
                              onConfirm({
                                title: 'Update item status?',
                                message: `Change "${item.title}" from ${item.status} to ${next}?`,
                                confirmLabel: `Set ${next}`,
                                onConfirm: () => onUpdateStatus(item, next),
                              });
                            }}
                            className="min-h-[40px] rounded-xl px-3 text-xs font-semibold bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                          >
                            <option value="open">Open</option>
                            <option value="returned">Returned</option>
                            <option value="hidden">Hidden</option>
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              onConfirm({
                                title: 'Delete this post?',
                                message: `Permanently delete "${item.title}", its ${item.comments.length} comment(s), and any Drive photo? This cannot be undone.`,
                                confirmLabel: 'Delete post',
                                tone: 'danger',
                                onConfirm: () => onDeleteItem(item),
                              })
                            }
                            aria-label={`Delete ${item.title}`}
                            className="min-w-[40px] min-h-[40px] rounded-xl bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/40 dark:hover:bg-red-950/70 dark:text-red-400 flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-lg font-semibold text-[#172230] dark:text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4E5E72] dark:text-slate-300 line-clamp-2">
                        {item.description}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5A6B80] dark:text-slate-400">
                        <span>
                          Poster: <strong className="text-[#172230] dark:text-slate-200">{item.name}</strong> ({item.email})
                        </span>
                        {item.phone && <span className="tabular-nums">Phone: {item.phone}</span>}
                        <button
                          type="button"
                          onClick={() => handleCopy(`item-${item.id}`, sid)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F0F4F8] dark:bg-slate-800 hover:bg-[#E2E8F0] dark:hover:bg-slate-700 font-mono text-[11px] font-semibold text-[#172230] dark:text-slate-100 transition-colors"
                        >
                          <span>ID: {sid}</span>
                          {copiedKey === `item-${item.id}` ? (
                            <Check className="w-3.5 h-3.5 text-[#2E8B63]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 opacity-70" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Comments moderation */}
                  {item.comments.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-[#5A6B80] dark:text-slate-400 inline-flex items-center gap-1.5 tabular-nums">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{item.comments.length} comment(s)</span>
                      </p>
                      <div className="space-y-2">
                        {item.comments.map((c) => {
                          const csid = c.studentId || 'Unknown';
                          return (
                            <div
                              key={c.id}
                              className="flex items-start justify-between gap-3 rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] px-3.5 py-2.5 text-xs"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-[#172230] dark:text-slate-100">
                                    {c.name}
                                  </span>
                                  <span className="text-[#64748B] dark:text-slate-400 tabular-nums">
                                    {timeAgo(c.createdAt)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(`c-${c.id}`, csid)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-800 font-mono text-[11px] font-medium text-[#334155] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                                  >
                                    <span>{csid}</span>
                                    {copiedKey === `c-${c.id}` ? (
                                      <Check className="w-3 h-3 text-[#2E8B63]" />
                                    ) : (
                                      <Copy className="w-3 h-3 opacity-60" />
                                    )}
                                  </button>
                                </div>
                                <p className="text-sm text-[#334155] dark:text-slate-200">{c.text}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onConfirm({
                                    title: 'Delete this comment?',
                                    message: `Remove comment by "${c.name}" from "${item.title}"?`,
                                    confirmLabel: 'Delete',
                                    tone: 'danger',
                                    onConfirm: () => onDeleteComment(c.id, item.title),
                                  })
                                }
                                aria-label="Delete comment"
                                className="min-w-[36px] min-h-[36px] rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center shrink-0 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
