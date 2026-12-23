import type { LostFoundItem } from '../types';

export function normalizeStudentId(raw: string): string {
  return String(raw || '').replace(/\s+/g, '').toUpperCase();
}

export function isValidStudentId(raw: string): boolean {
  const sid = normalizeStudentId(raw);
  // Accepts 24BT, 25BT, or 26BT followed by 3 or 4 digits (not all zeros)
  return /^(24|25|26)BT(?!0+0$)\d{3,4}$/.test(sid) && !/^(24|25|26)BT0+$/.test(sid);
}

export function isAdminAlias(raw: string): boolean {
  const sid = normalizeStudentId(raw);
  return sid === 'ADMIN' || sid.startsWith('ADMIN');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const p = phone.trim();
  return p === '' || /^\d{10}$/.test(p);
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function timeAgo(iso: string): string {
  if (!iso) return 'Just now';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return iso;
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  const d = new Date(dateStr);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return dateStr;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'lost', 'found', 'near', 'from', 'that', 'this', 'my', 'a', 'an', 'in', 'on', 'at', 'of', 'to',
]);

function extractWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export interface MatchResult {
  item: LostFoundItem;
  score: number;
  reasons: string[];
}

export function findPossibleMatches(target: LostFoundItem, allItems: LostFoundItem[]): MatchResult[] {
  const oppositeType = target.type === 'lost' ? 'found' : 'lost';
  const targetWords = new Set(extractWords(target.title));

  return allItems
    .filter(
      (candidate) =>
        candidate.id !== target.id &&
        candidate.type === oppositeType &&
        candidate.category === target.category &&
        candidate.status === 'open'
    )
    .map((candidate) => {
      let score = 0;
      const reasons: string[] = [];

      if (candidate.location && candidate.location === target.location) {
        score += 2;
        reasons.push(`Same location (${candidate.location})`);
      }

      const candWords = Array.from(new Set(extractWords(candidate.title)));
      const shared = candWords.filter((w) => targetWords.has(w));
      if (shared.length > 0) {
        score += shared.length;
        reasons.push(`Matches "${shared.slice(0, 3).join(', ')}"`);
      }

      return { item: candidate, score, reasons };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

/**
 * Resizes an image File to at most maxDim (800px) and returns base64 JPEG (without data URI prefix)
 * plus a preview data URL.
 */
export async function resizeImageToJpegBase64(
  file: File,
  maxDim = 800,
  quality = 0.82
): Promise<{ base64: string; previewUrl: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode the selected image.'));
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is not supported on this device.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const previewUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = previewUrl.replace(/^data:image\/jpeg;base64,/, '');

  if (base64.length > 2_000_000) {
    const smaller = canvas.toDataURL('image/jpeg', 0.65);
    return {
      base64: smaller.replace(/^data:image\/jpeg;base64,/, ''),
      previewUrl: smaller,
    };
  }
  return { base64, previewUrl };
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  // Prevent CSV formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportItemsToCsv(items: LostFoundItem[]): void {
  const headers = [
    'ID',
    'Type',
    'Status',
    'Title',
    'Category',
    'Location',
    'Date',
    'Description',
    'Poster Name',
    'Email',
    'Phone',
    'Student ID',
    'Holding',
    'Place',
    'Department',
    'Likes',
    'Comments',
    'Flags',
    'Created At',
    'Photo URL',
  ];

  const rows = items.map((item) => [
    item.id,
    item.type,
    item.status,
    item.title,
    item.category,
    item.location,
    item.date,
    item.description,
    item.name,
    item.email,
    item.phone,
    item.studentId ?? '',
    item.holding,
    item.place,
    item.department,
    item.likes,
    item.comments.length,
    item.flags ?? 0,
    item.createdAt,
    item.photo,
  ]);

  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `campus-lost-and-found-${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildShareUrl(itemId: string): string {
  return `${window.location.origin}${window.location.pathname}#item-${encodeURIComponent(itemId)}`;
}

export function parseSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function safeExternalUrl(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/jpeg;base64,') || trimmed.startsWith('data:image/png;base64,')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
