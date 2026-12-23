import { Heart, MessageCircle, Share2, CheckCircle2, CloudOff, ChevronRight } from 'lucide-react';
import type { LostFoundItem } from '../types';
import { timeAgo } from '../utils/helpers';
import { ItemMedia } from './ItemMedia';

interface ItemCardProps {
  item: LostFoundItem;
  onLike: (item: LostFoundItem) => void;
  onShare: (item: LostFoundItem) => void;
  onOpen: (item: LostFoundItem) => void;
  onZoom: (src: string, title: string) => void;
  liking?: boolean;
}

export function ItemCard({ item, onLike, onShare, onOpen, onZoom, liking = false }: ItemCardProps) {
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';

  return (
    <article
      className="group rounded-[24px] bg-white dark:bg-[#151E2A] overflow-hidden card-soft flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Large photo */}
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <ItemMedia
          src={item.photo}
          alt={item.title}
          category={item.category}
          type={item.type}
          className="w-full h-full"
          onClick={() => (item.photo ? onZoom(item.photo, item.title) : onOpen(item))}
        />
        {/* Measured scrim for readability */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent"
          aria-hidden="true"
        />

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wide text-white shadow-sm ${
              isLost ? 'bg-[#4A6FA5]' : 'bg-[#D97457]'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>
          {isReturned && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#2E8B63] text-white shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Returned</span>
            </span>
          )}
        </div>

        {item.pendingSync && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-600 text-white shadow-sm">
            <CloudOff className="w-3 h-3" />
            <span>Queued</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6FA5] rounded-lg"
        >
          <h3 className="text-[16px] font-semibold leading-snug text-[#172230] dark:text-slate-100 line-clamp-1 group-hover:text-[#4A6FA5] dark:group-hover:text-[#7AA2D6] transition-colors">
            {item.title}
          </h3>
          <p className="mt-1 text-xs text-[#5A6B80] dark:text-slate-400 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[140px]">{item.location}</span>
            <span aria-hidden="true">·</span>
            <span>{timeAgo(item.createdAt || item.date)}</span>
          </p>
        </button>

        {/* Actions row */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-1 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onLike(item)}
              disabled={liking}
              aria-label={item.liked ? 'Unlike item' : 'Like item'}
              aria-pressed={item.liked}
              className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold tabular-nums transition-colors ${
                item.liked
                  ? 'text-[#C86649] dark:text-[#F0A189] bg-[#FCECE6] dark:bg-[#2F1F1B]'
                  : 'text-[#5A6B80] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${item.liked ? 'fill-current' : ''}`} />
              <span>{item.likes}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpen(item)}
              aria-label="Open comments"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#5A6B80] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 tabular-nums transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{item.comments.length}</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(item)}
              aria-label="Share item link"
              className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-[#5A6B80] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpen(item)}
            className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1 text-xs font-semibold text-[#4A6FA5] dark:text-[#7AA2D6] hover:bg-[#EBF1F8] dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <span>Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
