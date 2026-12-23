import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Home as HomeIcon,
  CheckCircle2,
  SlidersHorizontal,
  WifiOff,
  RefreshCw,
  LogOut,
  Shield,
  PackageSearch,
  HandHeart,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import {
  CATEGORIES,
  LOCATIONS,
  type AppFilterState,
  type ItemType,
  type LostFoundItem,
  type SheetMetadata,
} from '../types';
import { timeAgo } from '../utils/helpers';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';
import { PWAInstallButton } from './PWAInstallButton';
import { ItemCard } from './ItemCard';
import { ItemMedia } from './ItemMedia';
import { SkeletonFeed } from './SkeletonFeed';

interface StudentHomeProps {
  items: LostFoundItem[];
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  queuedCount: number;
  syncingQueue: boolean;
  lastSync: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  connectedSheet: SheetMetadata | null;
  onChangeSheet?: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onRefresh: () => void;
  onSyncQueue: () => void;
  onOpenReport: (type: ItemType) => void;
  onOpenItem: (item: LostFoundItem) => void;
  onLike: (item: LostFoundItem) => void;
  onShare: (item: LostFoundItem) => void;
  onZoom: (src: string, title: string) => void;
  likingIds: Set<string>;
}

const PAGE_SIZE = 10;

export function StudentHome({
  items,
  loading,
  error,
  isOnline,
  queuedCount,
  syncingQueue,
  lastSync,
  isDark,
  onToggleTheme,
  connectedSheet,
  onChangeSheet,
  onOpenAdmin,
  onLogout,
  onRefresh,
  onSyncQueue,
  onOpenReport,
  onOpenItem,
  onLike,
  onShare,
  onZoom,
  likingIds,
}: StudentHomeProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'returned'>('home');
  const [filters, setFilters] = useState<AppFilterState>({
    search: '',
    type: 'all',
    category: 'all',
    location: 'all',
    date: '',
    status: 'all',
  });
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab, filters.search, filters.type, filters.category, filters.location, filters.date, filters.status]);

  const latestItems = useMemo(() => items.slice(0, 8), [items]);

  const filteredItems = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTab === 'returned' && item.status !== 'returned') return false;
      if (activeTab === 'home' && filters.status !== 'all' && item.status !== filters.status) return false;
      if (filters.type !== 'all' && item.type !== filters.type) return false;
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      if (filters.location !== 'all' && item.location !== filters.location) return false;
      if (filters.date && item.date !== filters.date) return false;
      if (q) {
        const hay = `${item.title} ${item.category} ${item.location} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeTab, filters]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  const activeFilterCount =
    (filters.type !== 'all' ? 1 : 0) +
    (filters.category !== 'all' ? 1 : 0) +
    (filters.location !== 'all' ? 1 : 0) +
    (filters.date ? 1 : 0) +
    (filters.status !== 'all' ? 1 : 0);

  const clearFilters = () => {
    setFilters({
      search: '',
      type: 'all',
      category: 'all',
      location: 'all',
      date: '',
      status: 'all',
    });
  };

  return (
    <div className="min-h-dvh bg-[#F6F8FA] dark:bg-[#0D131B] text-[#172230] dark:text-slate-100 mb-safe-bar md:pb-12">
      {/* Desktop top navigation bar */}
      <header className="hidden md:block sticky top-0 z-30 glass-bar border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="shrink-0"
          >
            <BrandMark compact />
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`min-h-[44px] px-1 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'home'
                  ? 'border-[#4A6FA5] text-[#4A6FA5] dark:border-[#7AA2D6] dark:text-[#7AA2D6]'
                  : 'border-transparent text-[#5A6B80] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('returned')}
              className={`min-h-[44px] px-1 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'returned'
                  ? 'border-[#2E8B63] text-[#2E8B63] dark:border-[#4BC18B] dark:text-[#4BC18B]'
                  : 'border-transparent text-[#5A6B80] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white'
              }`}
            >
              Returned
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] px-1 border-b-2 border-transparent text-[#5A6B80] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Admin
            </button>
            {connectedSheet && onChangeSheet && (
              <button
                type="button"
                onClick={onChangeSheet}
                className="min-h-[44px] px-1 border-b-2 border-transparent text-[#5A6B80] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white transition-colors whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Sheet</span>
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              className="min-h-[44px] px-4 rounded-2xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Report</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              title="Logout"
              className="min-w-[44px] min-h-[44px] rounded-2xl text-[#5A6B80] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Rounded steel-blue hero header */}
      <section className="max-w-7xl mx-auto md:px-6 md:pt-5">
        <div className="bg-gradient-to-br from-[#4A6FA5] via-[#42669B] to-[#345484] dark:from-[#1B2B42] dark:via-[#172538] dark:to-[#111C2C] text-white rounded-b-[28px] md:rounded-[28px] px-4 sm:px-6 pt-safe pb-5 sm:pb-6 shadow-lg shadow-[#4A6FA5]/15 dark:shadow-black/30">
          {/* Mobile top header row */}
          <div className="flex items-center justify-between gap-2 md:hidden mb-4">
            <BrandMark inverted compact />
            <div className="flex items-center gap-1.5">
              <PWAInstallButton compact />
              <ThemeToggle isDark={isDark} onToggle={onToggleTheme} inverted />
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open admin panel"
                className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
              >
                <Shield className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Logout"
                className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-balance">
                {activeTab === 'returned' ? 'Returned to owners' : 'Campus Lost & Found'}
              </h1>
              <p className="mt-1 text-sm text-white/80">
                {activeTab === 'returned'
                  ? 'Items safely reunited with their owners.'
                  : 'Spot something missing or found an item nearby? Post it in seconds.'}
              </p>
            </div>

            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                placeholder="Search items, locations, categories..."
                className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl bg-white dark:bg-[#0D131B] text-[#172230] dark:text-white placeholder:text-slate-400 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#E88D72]"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, search: '' }))}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal category chips */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(['all', ...CATEGORIES] as const).map((cat) => {
              const active = filters.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, category: cat }))}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'bg-white text-[#2F4E7A] shadow-sm'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-5 space-y-6">
        {/* Offline / queued sync banner */}
        {(!isOnline || queuedCount > 0) && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                {!isOnline
                  ? `Offline mode — showing cached items${lastSync ? ` (${timeAgo(lastSync)})` : ''}.`
                  : `${queuedCount} offline change(s) ready to sync.`}
              </span>
            </div>
            {isOnline && queuedCount > 0 && (
              <button
                type="button"
                onClick={onSyncQueue}
                disabled={syncingQueue}
                className="min-h-[36px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {syncingQueue ? 'Syncing...' : 'Sync now'}
              </button>
            )}
          </div>
        )}

        {/* Two side-by-side "I Lost" & "I Found" cards (compact smoothly on scroll) */}
        {activeTab === 'home' && (
          <section
            className={`grid grid-cols-2 gap-3 sm:gap-4 transition-transform duration-200 origin-top ${
              scrolled ? 'scale-[0.97] opacity-90' : 'scale-100 opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              className={`rounded-[24px] bg-[#EBF1F8] hover:bg-[#DCE7F4] dark:bg-[#162233] dark:hover:bg-[#1B2A40] text-left flex items-center gap-3.5 transition-all active:scale-[0.98] card-soft ${
                scrolled ? 'p-3.5' : 'p-4 sm:p-6'
              }`}
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#4A6FA5] text-white flex items-center justify-center shrink-0 shadow-sm">
                <PackageSearch className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[15px] sm:text-lg font-bold text-[#172230] dark:text-white leading-tight">
                  I Lost
                </p>
                {!scrolled && (
                  <p className="text-xs text-[#4E5E72] dark:text-slate-300 mt-0.5 line-clamp-1">
                    Post a missing item
                  </p>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenReport('found')}
              className={`rounded-[24px] bg-[#FCECE6] hover:bg-[#F7DFD5] dark:bg-[#2B1D1A] dark:hover:bg-[#35231F] text-left flex items-center gap-3.5 transition-all active:scale-[0.98] card-soft ${
                scrolled ? 'p-3.5' : 'p-4 sm:p-6'
              }`}
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#D97457] text-white flex items-center justify-center shrink-0 shadow-sm">
                <HandHeart className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[15px] sm:text-lg font-bold text-[#172230] dark:text-white leading-tight">
                  I Found
                </p>
                {!scrolled && (
                  <p className="text-xs text-[#5E4A43] dark:text-slate-300 mt-0.5 line-clamp-1">
                    Help return an item
                  </p>
                )}
              </div>
            </button>
          </section>
        )}

        {/* Latest horizontal strip */}
        {activeTab === 'home' && latestItems.length > 0 && !filters.search && activeFilterCount === 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#172230] dark:text-white">Latest</h2>
              <button
                type="button"
                onClick={() => {
                  const feedEl = document.getElementById('campus-feed-anchor');
                  feedEl?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="min-h-[40px] px-2 text-xs font-semibold text-[#4A6FA5] dark:text-[#7AA2D6] hover:underline"
              >
                View all
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {latestItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="w-36 sm:w-44 shrink-0 rounded-[20px] bg-white dark:bg-[#151E2A] overflow-hidden text-left card-soft transition-transform active:scale-[0.98]"
                >
                  <div className="aspect-[4/3] w-full">
                    <ItemMedia
                      src={item.photo}
                      alt={item.title}
                      category={item.category}
                      type={item.type}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-[#172230] dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#5A6B80] dark:text-slate-400 truncate mt-0.5">
                      {item.type === 'found' ? 'Found' : 'Lost'} · {timeAgo(item.createdAt || item.date)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Sticky frosted-glass filter bar */}
        <div
          id="campus-feed-anchor"
          className="sticky top-0 md:top-16 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 glass-bar border-b border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#EEF2F6] dark:bg-[#0D131B] shrink-0">
            {(['all', 'lost', 'found'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, type: t }))}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                  filters.type === t
                    ? t === 'lost'
                      ? 'bg-[#4A6FA5] text-white shadow-sm'
                      : t === 'found'
                        ? 'bg-[#D97457] text-white shadow-sm'
                        : 'bg-white dark:bg-[#1C2736] text-[#172230] dark:text-white shadow-sm'
                    : 'text-[#5A6B80] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Desktop inline dropdowns */}
            <div className="hidden lg:flex items-center gap-2">
              <select
                aria-label="Filter by location"
                value={filters.location}
                onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                className="min-h-[40px] rounded-xl px-3 text-xs font-medium bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-slate-100"
              >
                <option value="all">All locations</option>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <input
                type="date"
                aria-label="Filter by date"
                value={filters.date}
                onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
                className="min-h-[40px] rounded-xl px-3 text-xs font-medium bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-slate-100"
              />
              {activeTab === 'home' && (
                <select
                  aria-label="Filter by status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, status: e.target.value as 'all' | 'open' | 'returned' }))
                  }
                  className="min-h-[40px] rounded-xl px-3 text-xs font-medium bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-slate-100"
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="returned">Returned</option>
                </select>
              )}
            </div>

            {/* Mobile / Tablet filter trigger */}
            <button
              type="button"
              onClick={() => setShowFiltersDrawer(true)}
              className="lg:hidden min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#334155] dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh feed"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#475569] dark:text-slate-300"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Active error */}
        {error && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span>{error}</span>
            <button type="button" onClick={onRefresh} className="font-semibold underline whitespace-nowrap">
              Retry
            </button>
          </div>
        )}

        {/* Feed */}
        {loading && items.length === 0 ? (
          <SkeletonFeed count={6} />
        ) : visibleItems.length === 0 ? (
          <div className="rounded-[24px] bg-white dark:bg-[#151E2A] px-6 py-14 text-center card-soft space-y-3">
            <h3 className="text-lg font-semibold text-[#172230] dark:text-white">
              {items.length === 0 ? 'No campus items posted yet' : 'No items match your filters'}
            </h3>
            <p className="text-sm text-[#5A6B80] dark:text-slate-400 max-w-sm mx-auto">
              {items.length === 0
                ? 'Be the first to report a lost or found item on campus.'
                : 'Try resetting your filters or searching a different keyword.'}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              {activeFilterCount > 0 || filters.search ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] px-5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-[#172230] dark:text-white"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenReport('lost')}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#4A6FA5] text-white text-sm font-semibold"
                >
                  Report an item
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {visibleItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onLike={onLike}
                  onShare={onShare}
                  onOpen={onOpenItem}
                  onZoom={onZoom}
                  liking={likingIds.has(item.id)}
                />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                  className="min-h-[46px] px-6 rounded-2xl bg-white dark:bg-[#151E2A] hover:bg-slate-50 dark:hover:bg-[#1C2736] text-sm font-semibold text-[#4A6FA5] dark:text-[#7AA2D6] card-soft transition-colors tabular-nums"
                >
                  Load more ({filteredItems.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile bottom tab bar (Home, +, Returned) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 glass-bar border-t border-slate-200/80 dark:border-slate-800/80 pb-safe"
      >
        <div className="grid grid-cols-3 items-center h-14 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'home'
                ? 'text-[#4A6FA5] dark:text-[#7AA2D6]'
                : 'text-[#64748B] dark:text-slate-400'
            }`}
          >
            <HomeIcon className="w-5 h-5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenReport('lost')}
            aria-label="Report lost or found item"
            className="flex flex-col items-center justify-center -mt-4"
          >
            <span className="w-12 h-12 rounded-2xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white shadow-lg shadow-[#4A6FA5]/35 flex items-center justify-center transition-transform active:scale-95">
              <Plus className="w-6 h-6" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('returned');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'returned'
                ? 'text-[#2E8B63] dark:text-[#4BC18B]'
                : 'text-[#64748B] dark:text-slate-400'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Returned</span>
          </button>
        </div>
      </nav>

      {/* Mobile filter bottom sheet */}
      {showFiltersDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#0F172A]/50 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFiltersDrawer(false);
          }}
        >
          <div className="w-full bg-white dark:bg-[#151E2A] rounded-t-[28px] p-5 pb-safe sheet-shadow animate-sheet-up space-y-4">
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#172230] dark:text-white">Filters</h3>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-3 text-xs font-semibold text-[#4A6FA5] dark:text-[#7AA2D6]"
              >
                Reset all
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#5A6B80] dark:text-slate-400">Category</span>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                  className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white"
                >
                  <option value="all">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#5A6B80] dark:text-slate-400">Location</span>
                <select
                  value={filters.location}
                  onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                  className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white"
                >
                  <option value="all">All locations</option>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#5A6B80] dark:text-slate-400">Date</span>
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
                  className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white"
                />
              </label>

              {activeTab === 'home' && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5A6B80] dark:text-slate-400">Status</span>
                  <select
                    value={filters.status}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, status: e.target.value as 'all' | 'open' | 'returned' }))
                    }
                    className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white"
                  >
                    <option value="all">All statuses</option>
                    <option value="open">Open</option>
                    <option value="returned">Returned</option>
                  </select>
                </label>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFiltersDrawer(false)}
              className="w-full min-h-[48px] rounded-2xl bg-[#4A6FA5] text-white text-sm font-semibold"
            >
              Show {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
