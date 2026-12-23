export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'returned' | 'hidden';
export type HoldingType = 'with_me' | 'submitted';
export type ThemeMode = 'system' | 'light' | 'dark';
export type BackendMode = 'workspace' | 'apps_script';

export const CATEGORIES = [
  'Electronics',
  'ID Card',
  'Keys',
  'Wallet',
  'Books',
  'Clothing',
  'Bag',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const LOCATIONS = [
  'Main Library',
  'Canteen',
  'Academic Block',
  'Auditorium',
  'Parking Area',
  'Main Gate',
  'Hostel',
  'Sports Ground',
  'Other',
] as const;

export type CampusLocation = (typeof LOCATIONS)[number];

export interface ItemComment {
  id: string;
  name: string;
  text: string;
  createdAt: string;
  studentId?: string;
}

export interface LostFoundItem {
  id: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  holding: HoldingType | '';
  place: string;
  department: string;
  photo: string;
  status: ItemStatus;
  createdAt: string;
  likes: number;
  liked: boolean;
  comments: ItemComment[];
  studentId?: string;
  flags?: number;
  pendingSync?: boolean;
}

export interface CreateItemPayload {
  code: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  pin: string;
  holding: HoldingType | '';
  place: string;
  department: string;
  image: string; // base64 JPEG without data: prefix
}

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  url: string;
}

export type QueuedAction =
  | { id: string; createdAt: string; kind: 'like'; itemId: string; studentId: string }
  | { id: string; createdAt: string; kind: 'comment'; itemId: string; name: string; text: string; studentId: string }
  | { id: string; createdAt: string; kind: 'report'; itemId: string; studentId: string }
  | { id: string; createdAt: string; kind: 'create'; payload: CreateItemPayload; studentId: string; tempId: string };

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary' | 'warning';
  onConfirm: () => void | Promise<void>;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error' | 'warning';
}

export interface AppFilterState {
  search: string;
  type: 'all' | ItemType;
  category: string;
  location: string;
  date: string;
  status: 'all' | 'open' | 'returned';
}
