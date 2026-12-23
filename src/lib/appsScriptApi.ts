import type { CreateItemPayload, ItemStatus, LostFoundItem } from '../types';

export const APPS_SCRIPT_API_URL: string = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '';

export interface ApiResponse<T = unknown> {
  ok: boolean;
  error?: string;
  items?: LostFoundItem[];
  isAdmin?: boolean;
  data?: T;
}

async function postApi(body: Record<string, unknown>, signal?: AbortSignal): Promise<ApiResponse> {
  if (!APPS_SCRIPT_API_URL) {
    throw new Error('VITE_API_URL is not configured. Sign in with Google Sheets & Drive or add VITE_API_URL to your environment.');
  }

  // Content-Type: text/plain avoids CORS preflight on Google Apps Script Web Apps
  const res = await fetch(APPS_SCRIPT_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    throw new Error('Server did not respond properly. Please try again.');
  }

  const data = (await res.json()) as ApiResponse;
  if (!data.ok) {
    throw new Error(data.error || 'Request failed. Please try again.');
  }
  return data;
}

export const appsScriptApi = {
  login: (studentId: string) => postApi({ action: 'login', studentId }),
  list: async (studentId: string, signal?: AbortSignal): Promise<LostFoundItem[]> => {
    const res = await postApi({ action: 'list', studentId }, signal);
    return Array.isArray(res.items) ? res.items : [];
  },
  create: (studentId: string, payload: CreateItemPayload) =>
    postApi({ action: 'create', studentId, ...payload }),
  like: (studentId: string, id: string) => postApi({ action: 'like', studentId, id }),
  comment: (studentId: string, id: string, name: string, text: string) =>
    postApi({ action: 'comment', studentId, id, name, text }),
  report: (studentId: string, id: string) => postApi({ action: 'report', studentId, id }),
  resolve: (studentId: string, id: string, pin: string) =>
    postApi({ action: 'resolve', studentId, id, pin }),
  notify: (studentId: string, id: string, name: string, email: string, text: string) =>
    postApi({ action: 'notify', studentId, id, name, email, text }),

  adminList: async (key: string, signal?: AbortSignal): Promise<LostFoundItem[]> => {
    const res = await postApi({ action: 'adminList', key }, signal);
    return Array.isArray(res.items) ? res.items : [];
  },
  adminStatus: (key: string, id: string, status: ItemStatus) =>
    postApi({ action: 'adminStatus', key, id, status }),
  adminDelete: (key: string, id: string) => postApi({ action: 'adminDelete', key, id }),
  adminDeleteComment: (key: string, id: string) =>
    postApi({ action: 'adminDeleteComment', key, id }),
};
