import type { LostFoundItem, QueuedAction, SheetMetadata } from '../types';

const KEYS = {
  items: 'lf_cached_items_v1',
  queue: 'lf_offline_queue_v1',
  sheet: 'lf_connected_sheet_v1',
  lastSync: 'lf_last_sync_v1',
  studentId: 'lf_student_id',
} as const;

export function saveCachedItems(items: LostFoundItem[]): void {
  try {
    // Strip transient local preview bloat only if exceeding quota
    localStorage.setItem(KEYS.items, JSON.stringify(items));
    localStorage.setItem(KEYS.lastSync, new Date().toISOString());
  } catch {
    try {
      const compact = items.slice(0, 60);
      localStorage.setItem(KEYS.items, JSON.stringify(compact));
    } catch {
      // Storage full; fail silently
    }
  }
}

export function loadCachedItems(): LostFoundItem[] {
  try {
    const raw = localStorage.getItem(KEYS.items);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getLastSyncTime(): string | null {
  try {
    return localStorage.getItem(KEYS.lastSync);
  } catch {
    return null;
  }
}

export function saveOfflineQueue(queue: QueuedAction[]): void {
  try {
    localStorage.setItem(KEYS.queue, JSON.stringify(queue));
  } catch {
    // ignore storage errors
  }
}

export function loadOfflineQueue(): QueuedAction[] {
  try {
    const raw = localStorage.getItem(KEYS.queue);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueAction(action: QueuedAction): QueuedAction[] {
  const current = loadOfflineQueue();
  const next = [...current, action];
  saveOfflineQueue(next);
  return next;
}

export function saveConnectedSheet(sheet: SheetMetadata | null): void {
  try {
    if (sheet) {
      localStorage.setItem(KEYS.sheet, JSON.stringify(sheet));
    } else {
      localStorage.removeItem(KEYS.sheet);
    }
  } catch {
    // ignore
  }
}

export function loadConnectedSheet(): SheetMetadata | null {
  try {
    const raw = localStorage.getItem(KEYS.sheet);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SheetMetadata;
    return parsed?.spreadsheetId ? parsed : null;
  } catch {
    return null;
  }
}

// Keep BT ID in sessionStorage as specified
export function saveSessionStudentId(sid: string | null): void {
  try {
    if (sid) {
      sessionStorage.setItem(KEYS.studentId, sid);
    } else {
      sessionStorage.removeItem(KEYS.studentId);
    }
  } catch {
    // ignore
  }
}

export function loadSessionStudentId(): string | null {
  try {
    return sessionStorage.getItem(KEYS.studentId);
  } catch {
    return null;
  }
}
