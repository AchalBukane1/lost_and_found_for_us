import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  CreditCard,
  KeyRound,
  Package,
  Shirt,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { safeExternalUrl } from '../utils/helpers';

interface ItemMediaProps {
  src?: string;
  alt: string;
  category: string;
  type: 'lost' | 'found';
  className?: string;
  onClick?: () => void;
}

function CategoryIcon({ category, className }: { category: string; className: string }) {
  switch (category) {
    case 'Electronics':
      return <Smartphone className={className} />;
    case 'ID Card':
      return <CreditCard className={className} />;
    case 'Keys':
      return <KeyRound className={className} />;
    case 'Wallet':
      return <Wallet className={className} />;
    case 'Books':
      return <BookOpen className={className} />;
    case 'Clothing':
      return <Shirt className={className} />;
    case 'Bag':
      return <Backpack className={className} />;
    default:
      return <Package className={className} />;
  }
}

export function ItemMedia({ src, alt, category, type, className = '', onClick }: ItemMediaProps) {
  const [failed, setFailed] = useState(false);
  const safeUrl = src ? safeExternalUrl(src) : null;
  const showImage = Boolean(safeUrl && !failed);

  const fallbackBg =
    type === 'found'
      ? 'bg-gradient-to-br from-[#FCECE6] via-[#F9DFD5] to-[#F3CFC1] dark:from-[#2C201E] dark:via-[#261D1C] dark:to-[#1E191B]'
      : 'bg-gradient-to-br from-[#EBF1F8] via-[#DCE7F4] to-[#CCDCEE] dark:from-[#1A2535] dark:via-[#172130] dark:to-[#131C28]';

  const iconTint =
    type === 'found'
      ? 'text-[#C86649] dark:text-[#F0A189]'
      : 'text-[#4A6FA5] dark:text-[#7AA2D6]';

  const interactive = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden ${fallbackBg} ${
        interactive ? 'cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6FA5]' : ''
      } ${className}`}
    >
      {showImage ? (
        <img
          src={safeUrl!}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/75 dark:bg-white/10 flex items-center justify-center shadow-sm">
            <CategoryIcon category={category} className={`w-6 h-6 ${iconTint}`} />
          </div>
          <span className="text-xs font-medium text-[#475569] dark:text-slate-300 truncate max-w-full">
            {category || 'Campus Item'}
          </span>
        </div>
      )}
    </div>
  );
}
