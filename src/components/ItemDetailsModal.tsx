import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Mail,
  Bell,
  Share2,
  CheckCircle2,
  Flag,
  MapPin,
  Calendar,
  User as UserIcon,
  Phone,
  Send,
  Building2,
  Sparkles,
  Heart,
} from 'lucide-react';
import type { LostFoundItem } from '../types';
import {
  findPossibleMatches,
  formatDisplayDate,
  isValidEmail,
  isValidPin,
  timeAgo,
} from '../utils/helpers';
import { ItemMedia } from './ItemMedia';

interface ItemDetailsModalProps {
  item: LostFoundItem | null;
  allItems: LostFoundItem[];
  onClose: () => void;
  onSelectItem: (item: LostFoundItem) => void;
  onLike: (item: LostFoundItem) => void;
  onShare: (item: LostFoundItem) => void;
  onComment: (itemId: string, name: string, text: string) => Promise<void>;
  onReport: (item: LostFoundItem) => void;
  onResolve: (item: LostFoundItem, pin: string) => Promise<void>;
  onNotify: (item: LostFoundItem, name: string, email: string, text: string) => Promise<void>;
  onZoom: (src: string, title: string) => void;
  supportsServerNotify: boolean;
}

export function ItemDetailsModal({
  item,
  allItems,
  onClose,
  onSelectItem,
  onLike,
  onShare,
  onComment,
  onReport,
  onResolve,
  onNotify,
  onZoom,
  supportsServerNotify,
}: ItemDetailsModalProps) {
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState('');
  const [resolving, setResolving] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [showNotify, setShowNotify] = useState(false);
  const [notifyName, setNotifyName] = useState('');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyText, setNotifyText] = useState('');
  const [notifying, setNotifying] = useState(false);
  const [notifyError, setNotifyError] = useState<string | null>(null);

  useEffect(() => {
    setShowPin(false);
    setPin('');
    setPinError(null);
    setShowNotify(false);
    setNotifyError(null);
    setCommentError(null);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  const matches = useMemo(() => {
    if (!item) return [];
    return findPossibleMatches(item, allItems);
  }, [item, allItems]);

  if (!item) return null;

  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError(null);
    if (!commentName.trim() || !commentText.trim()) {
      setCommentError('Enter your name and comment.');
      return;
    }
    setPostingComment(true);
    try {
      await onComment(item.id, commentName.trim(), commentText.trim());
      setCommentText('');
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (!isValidPin(pin)) {
      setPinError('Enter the 4-digit PIN set when posting.');
      return;
    }
    setResolving(true);
    try {
      await onResolve(item, pin.trim());
      setShowPin(false);
      setPin('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Wrong PIN.');
    } finally {
      setResolving(false);
    }
  };

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifyError(null);
    if (!notifyName.trim() || !isValidEmail(notifyEmail)) {
      setNotifyError('Enter your name and a valid email address.');
      return;
    }
    setNotifying(true);
    try {
      await onNotify(
        item,
        notifyName.trim(),
        notifyEmail.trim(),
        notifyText.trim() || `Hi, I saw your "${item.title}" post on Campus Lost & Found.`
      );
      setShowNotify(false);
      setNotifyText('');
    } catch (err) {
      setNotifyError(err instanceof Error ? err.message : 'Could not send notification.');
    } finally {
      setNotifying(false);
    }
  };

  const mailtoHref = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(
    `Campus Lost & Found: ${item.title}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0F172A]/55 backdrop-blur-sm md:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-2xl max-h-[92dvh] bg-white dark:bg-[#151E2A] rounded-t-[28px] md:rounded-[24px] flex flex-col overflow-hidden sheet-shadow animate-sheet-up md:animate-modal-pop">
        {/* Sticky modal bar */}
        <div className="flex items-center justify-between px-5 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold text-white shrink-0 ${
                isLost ? 'bg-[#4A6FA5]' : 'bg-[#D97457]'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            {isReturned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2E8B63] text-white shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Returned</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onLike(item)}
              aria-label={item.liked ? 'Unlike item' : 'Like item'}
              className={`min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums transition-colors ${
                item.liked
                  ? 'text-[#C86649] bg-[#FCECE6] dark:bg-[#2F1F1B] dark:text-[#F0A189]'
                  : 'text-[#5A6B80] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${item.liked ? 'fill-current' : ''}`} />
              <span>{item.likes}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 pb-safe">
          {/* Media */}
          <div className="rounded-[20px] overflow-hidden aspect-[16/10] w-full">
            <ItemMedia
              src={item.photo}
              alt={item.title}
              category={item.category}
              type={item.type}
              className="w-full h-full"
              onClick={item.photo ? () => onZoom(item.photo, item.title) : undefined}
            />
          </div>

          {/* Core info */}
          <div className="space-y-3">
            <div>
              <h2 className="text-2xl font-bold leading-tight text-[#172230] dark:text-white">
                {item.title}
              </h2>
              <p className="mt-1 text-xs text-[#5A6B80] dark:text-slate-400 tabular-nums">
                {item.category} · Posted {timeAgo(item.createdAt || item.date)}
              </p>
            </div>

            <p className="text-[15px] leading-relaxed text-[#334155] dark:text-slate-200 whitespace-pre-line">
              {item.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm">
              <div className="flex items-center gap-2.5 text-[#334155] dark:text-slate-300">
                <MapPin className="w-4 h-4 text-[#4A6FA5] dark:text-[#7AA2D6] shrink-0" />
                <span>{item.location}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#334155] dark:text-slate-300 tabular-nums">
                <Calendar className="w-4 h-4 text-[#4A6FA5] dark:text-[#7AA2D6] shrink-0" />
                <span>{formatDisplayDate(item.date)}</span>
              </div>
              {item.type === 'found' && (
                <div className="flex items-start gap-2.5 text-[#334155] dark:text-slate-300 sm:col-span-2">
                  <Building2 className="w-4 h-4 text-[#C86649] dark:text-[#F0A189] shrink-0 mt-0.5" />
                  <span>
                    {item.holding === 'submitted'
                      ? `Submitted at ${item.place || 'campus desk'}${
                          item.department ? ` (${item.department})` : ''
                        }`
                      : 'With finder'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Poster contact (never shows student ID) */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#172230] dark:text-white">Contact details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#334155] dark:text-slate-300">
              <div className="flex items-center gap-2.5">
                <UserIcon className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{item.name}</span>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <a href={mailtoHref} className="truncate text-[#4A6FA5] dark:text-[#7AA2D6] hover:underline">
                  {item.email}
                </a>
              </div>
              {item.phone && (
                <div className="flex items-center gap-2.5 tabular-nums">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`tel:${item.phone}`} className="text-[#4A6FA5] dark:text-[#7AA2D6] hover:underline">
                    {item.phone}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Primary action bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <a
              href={mailtoHref}
              className="min-h-[46px] rounded-2xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4" />
              <span>Email</span>
            </a>

            <button
              type="button"
              onClick={() => {
                if (supportsServerNotify) {
                  setShowNotify((v) => !v);
                  setShowPin(false);
                } else {
                  window.location.href = mailtoHref;
                }
              }}
              className="min-h-[46px] rounded-2xl bg-[#FCECE6] hover:bg-[#F7DBD0] text-[#B45338] dark:bg-[#2F1F1B] dark:hover:bg-[#3C2620] dark:text-[#F0A189] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span>Notify</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(item)}
              className="min-h-[46px] rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#172230] dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>

            {!isReturned && (
              <button
                type="button"
                onClick={() => {
                  setShowPin((v) => !v);
                  setShowNotify(false);
                }}
                className="min-h-[46px] rounded-2xl bg-[#E8F5EE] hover:bg-[#D4EDDF] text-[#1D6A49] dark:bg-[#173026] dark:hover:bg-[#1E3E31] dark:text-[#4BC18B] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Returned</span>
              </button>
            )}
          </div>

          {/* Notify inline form */}
          {showNotify && supportsServerNotify && (
            <form
              onSubmit={handleNotifySubmit}
              className="rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] p-4 space-y-3"
            >
              <h4 className="text-sm font-semibold text-[#172230] dark:text-white">
                Send an email notification to the poster
              </h4>
              {notifyError && <p className="text-xs text-red-600 dark:text-red-400">{notifyError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Your name"
                  value={notifyName}
                  onChange={(e) => setNotifyName(e.target.value)}
                  className="min-h-[44px] rounded-xl px-3.5 text-sm bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                />
                <input
                  type="email"
                  placeholder="Your email"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  className="min-h-[44px] rounded-xl px-3.5 text-sm bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Write a short message..."
                value={notifyText}
                onChange={(e) => setNotifyText(e.target.value)}
                className="w-full rounded-xl p-3.5 text-sm bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
              />
              <button
                type="submit"
                disabled={notifying}
                className="min-h-[44px] px-4 rounded-xl bg-[#D97457] hover:bg-[#C76548] text-white text-sm font-semibold disabled:opacity-60"
              >
                {notifying ? 'Sending...' : 'Send notification'}
              </button>
            </form>
          )}

          {/* Mark as returned PIN form */}
          {showPin && !isReturned && (
            <form
              onSubmit={handleResolveSubmit}
              className="rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] p-4 space-y-3"
            >
              <h4 className="text-sm font-semibold text-[#172230] dark:text-white">
                Mark item as returned
              </h4>
              <p className="text-xs text-[#5A6B80] dark:text-slate-400">
                Enter the 4-digit PIN chosen when this post was created.
              </p>
              {pinError && <p className="text-xs text-red-600 dark:text-red-400">{pinError}</p>}
              <div className="flex gap-2.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4-digit PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="flex-1 min-h-[46px] rounded-xl px-4 text-base tracking-[0.3em] bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2E8B63]"
                />
                <button
                  type="submit"
                  disabled={resolving}
                  className="min-h-[46px] px-5 rounded-xl bg-[#2E8B63] hover:bg-[#247251] text-white text-sm font-semibold disabled:opacity-60 whitespace-nowrap"
                >
                  {resolving ? 'Saving...' : 'Confirm'}
                </button>
              </div>
            </form>
          )}

          {/* Possible matches */}
          {matches.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#172230] dark:text-white">
                <Sparkles className="w-4 h-4 text-[#E88D72]" />
                <span>Possible matches</span>
              </div>
              <div className="space-y-2.5">
                {matches.map(({ item: match, reasons }) => (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => onSelectItem(match)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] hover:bg-[#EBF1F8] dark:hover:bg-slate-800/80 text-left transition-colors"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                      <ItemMedia
                        src={match.photo}
                        alt={match.title}
                        category={match.category}
                        type={match.type}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#172230] dark:text-white truncate">
                        {match.title}
                      </p>
                      <p className="text-xs text-[#5A6B80] dark:text-slate-400 truncate">
                        {match.type === 'found' ? 'Found' : 'Lost'} · {match.location}
                      </p>
                      <p className="text-[11px] font-medium text-[#4A6FA5] dark:text-[#7AA2D6] truncate mt-0.5">
                        {reasons.join(' · ')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-[#172230] dark:text-white tabular-nums">
              Comments ({item.comments.length})
            </h3>

            {item.comments.length === 0 ? (
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                No comments yet. Add a tip or question if you recognize this item.
              </p>
            ) : (
              <div className="space-y-3">
                {item.comments.map((c) => (
                  <div key={c.id} className="rounded-2xl bg-[#F6F8FA] dark:bg-[#0D131B] px-4 py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#172230] dark:text-slate-100">{c.name}</span>
                      <span className="text-[#64748B] dark:text-slate-400 tabular-nums">
                        {timeAgo(c.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#334155] dark:text-slate-200 whitespace-pre-line">
                      {c.text}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleCommentSubmit} className="space-y-2.5">
              {commentError && <p className="text-xs text-red-600 dark:text-red-400">{commentError}</p>}
              <input
                type="text"
                placeholder="Your name"
                value={commentName}
                onChange={(e) => setCommentName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl px-3.5 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Write a helpful comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-xl px-3.5 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
                />
                <button
                  type="submit"
                  disabled={postingComment}
                  aria-label="Post comment"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-[#4A6FA5] hover:bg-[#3B5B8A] text-white flex items-center justify-center shrink-0 disabled:opacity-60 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Report button */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => onReport(item)}
              className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report post</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
