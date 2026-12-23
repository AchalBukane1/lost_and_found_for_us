import { useEffect } from 'react';
import { X } from 'lucide-react';
import { safeExternalUrl } from '../utils/helpers';

interface PhotoLightboxProps {
  photo: { src: string; title: string } | null;
  onClose: () => void;
}

export function PhotoLightbox({ photo, onClose }: PhotoLightboxProps) {
  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photo, onClose]);

  if (!photo) return null;
  const safe = safeExternalUrl(photo.src);
  if (!safe) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo preview"
        className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
      >
        <X className="w-6 h-6" />
      </button>
      <img
        src={safe}
        alt={photo.title}
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-w-full max-h-[82dvh] rounded-2xl object-contain shadow-2xl"
      />
      <p className="mt-3 text-sm font-medium text-white/90 text-center">{photo.title}</p>
    </div>
  );
}
