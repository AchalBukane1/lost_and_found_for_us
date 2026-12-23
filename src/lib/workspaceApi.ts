import type { CreateItemPayload, ItemComment, ItemStatus, LostFoundItem, SheetMetadata } from '../types';
import { getAccessToken } from './googleAuth';

const ITEM_COLS = [
  'id',
  'type',
  'title',
  'category',
  'description',
  'location',
  'date',
  'name',
  'email',
  'phone',
  'holding',
  'place',
  'department',
  'photo',
  'status',
  'createdAt',
  'studentId',
  'pin',
  'likedBy',
  'flags',
] as const;

const COMM_COLS = ['id', 'itemId', 'name', 'text', 'createdAt', 'studentId'] as const;

export class AuthExpiredError extends Error {
  constructor(message = 'Your Google session expired. Please sign in again.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink';

function requireToken(explicit?: string | null): string {
  const token = explicit ?? getAccessToken();
  if (!token) throw new AuthExpiredError();
  return token;
}

async function googleFetch(url: string, init: RequestInit = {}, explicitToken?: string | null): Promise<Response> {
  const token = requireToken(explicitToken);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    throw new AuthExpiredError();
  }
  return res;
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error?.message) return String(data.error.message);
  } catch {
    // ignore parse error
  }
  return fallback;
}

function sanitizeSheetCell(v: unknown): string {
  const str = String(v ?? '').trim().slice(0, 500);
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function stripLeadingQuote(v: unknown): string {
  const str = String(v ?? '');
  return str.startsWith("'") ? str.slice(1) : str;
}

function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

function columnLetter(indexZeroBased: number): string {
  let n = indexZeroBased + 1;
  let letter = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

interface RawSheetInfo {
  title: string;
  itemsSheetName: string;
  itemsSheetId: number;
  commentsSheetName: string;
  commentsSheetId: number;
}

async function fetchSheetInfo(spreadsheetId: string, token?: string | null): Promise<RawSheetInfo> {
  const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties`;
  const res = await googleFetch(url, {}, token);
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not access that Google Sheet. Check the link or ID.'));
  }
  const data = await res.json();
  const sheets: Array<{ properties: { sheetId: number; title: string } }> = data.sheets || [];
  let itemsSheet = sheets.find((s) => s.properties.title.toLowerCase() === 'items');
  let commentsSheet = sheets.find((s) => s.properties.title.toLowerCase() === 'comments');

  // If tabs don't exist yet, create them via batchUpdate
  const addRequests: Array<Record<string, unknown>> = [];
  if (!itemsSheet) {
    addRequests.push({ addSheet: { properties: { title: 'Items' } } });
  }
  if (!commentsSheet) {
    addRequests.push({ addSheet: { properties: { title: 'Comments' } } });
  }

  if (addRequests.length > 0) {
    const patchRes = await googleFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: addRequests }),
      },
      token
    );
    if (!patchRes.ok) {
      throw new Error(await readErrorMessage(patchRes, 'Could not initialize Items and Comments tabs.'));
    }
    const patchData = await patchRes.json();
    const replies: Array<{ addSheet?: { properties: { sheetId: number; title: string } } }> = patchData.replies || [];
    for (const r of replies) {
      if (r.addSheet?.properties.title === 'Items') itemsSheet = { properties: r.addSheet.properties };
      if (r.addSheet?.properties.title === 'Comments') commentsSheet = { properties: r.addSheet.properties };
    }
    // Seed column headers for newly added sheets
    const headerUpdates: Array<{ range: string; values: string[][] }> = [];
    if (addRequests.some((req) => (req.addSheet as { properties: { title: string } })?.properties.title === 'Items')) {
      headerUpdates.push({ range: `${quoteSheetName('Items')}!A1`, values: [[...ITEM_COLS]] });
    }
    if (addRequests.some((req) => (req.addSheet as { properties: { title: string } })?.properties.title === 'Comments')) {
      headerUpdates.push({ range: `${quoteSheetName('Comments')}!A1`, values: [[...COMM_COLS]] });
    }
    if (headerUpdates.length > 0) {
      await googleFetch(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ valueInputOption: 'RAW', data: headerUpdates }),
        },
        token
      );
    }
  }

  return {
    title: String(data?.properties?.title || 'Campus Lost & Found'),
    itemsSheetName: itemsSheet!.properties.title,
    itemsSheetId: itemsSheet!.properties.sheetId,
    commentsSheetName: commentsSheet!.properties.title,
    commentsSheetId: commentsSheet!.properties.sheetId,
  };
}

export async function listAppSpreadsheets(token?: string | null): Promise<SheetMetadata[]> {
  const q = encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
  const url = `${DRIVE_BASE}/files?q=${q}&fields=files(id,name,webViewLink)&pageSize=20&orderBy=modifiedTime%20desc`;
  const res = await googleFetch(url, {}, token);
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not list your Google Sheets.'));
  }
  const data = await res.json();
  const files: Array<{ id: string; name: string; webViewLink?: string }> = data.files || [];
  return files.map((f) => ({
    spreadsheetId: f.id,
    title: f.name,
    url: f.webViewLink || `https://docs.google.com/spreadsheets/d/${f.id}/edit`,
  }));
}

export async function createCampusSpreadsheet(
  title = 'Campus Lost & Found Data',
  token?: string | null
): Promise<SheetMetadata> {
  const body = {
    properties: { title },
    sheets: [
      { properties: { title: 'Items', gridProperties: { frozenRowCount: 1 } } },
      { properties: { title: 'Comments', gridProperties: { frozenRowCount: 1 } } },
    ],
  };

  const res = await googleFetch(
    SHEETS_BASE,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    token
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not create the Google Sheet.'));
  }
  const created = await res.json();
  const spreadsheetId = String(created.spreadsheetId);

  const headerRes = await googleFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: `${quoteSheetName('Items')}!A1`, values: [[...ITEM_COLS]] },
          { range: `${quoteSheetName('Comments')}!A1`, values: [[...COMM_COLS]] },
        ],
      }),
    },
    token
  );
  if (!headerRes.ok) {
    throw new Error(await readErrorMessage(headerRes, 'Sheet created, but headers could not be written.'));
  }

  return {
    spreadsheetId,
    title,
    url: String(created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`),
  };
}

export async function verifySpreadsheet(spreadsheetId: string, token?: string | null): Promise<SheetMetadata> {
  const info = await fetchSheetInfo(spreadsheetId, token);
  return {
    spreadsheetId,
    title: info.title,
    url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

interface RawRowItem {
  row: number; // 1-indexed sheet row
  id: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  holding: 'with_me' | 'submitted' | '';
  place: string;
  department: string;
  photo: string;
  status: ItemStatus;
  createdAt: string;
  studentId: string;
  pin: string;
  likedBy: string;
  flags: number;
}

interface RawRowComment {
  row: number;
  id: string;
  itemId: string;
  name: string;
  text: string;
  createdAt: string;
  studentId: string;
}

async function readRawData(
  spreadsheetId: string,
  token?: string | null
): Promise<{ info: RawSheetInfo; items: RawRowItem[]; comments: RawRowComment[] }> {
  const info = await fetchSheetInfo(spreadsheetId, token);
  const ranges = [
    `ranges=${encodeURIComponent(`${quoteSheetName(info.itemsSheetName)}!A1:T`)}`,
    `ranges=${encodeURIComponent(`${quoteSheetName(info.commentsSheetName)}!A1:F`)}`,
  ].join('&');

  const res = await googleFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${ranges}`,
    {},
    token
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not load items from Google Sheets.'));
  }
  const data = await res.json();
  const valueRanges: Array<{ values?: string[][] }> = data.valueRanges || [];
  const itemRows = (valueRanges[0]?.values || []).slice(1);
  const commentRows = (valueRanges[1]?.values || []).slice(1);

  const items: RawRowItem[] = itemRows
    .map((r, i) => {
      const get = (col: (typeof ITEM_COLS)[number]) => r[ITEM_COLS.indexOf(col)] ?? '';
      const rawType = stripLeadingQuote(get('type')).toLowerCase();
      const rawStatus = stripLeadingQuote(get('status')).toLowerCase();
      const rawHolding = stripLeadingQuote(get('holding')).toLowerCase();
      return {
        row: i + 2,
        id: String(get('id')),
        type: rawType === 'found' ? 'found' : 'lost',
        title: stripLeadingQuote(get('title')),
        category: stripLeadingQuote(get('category')) || 'Other',
        description: stripLeadingQuote(get('description')),
        location: stripLeadingQuote(get('location')) || 'Other',
        date: stripLeadingQuote(get('date')),
        name: stripLeadingQuote(get('name')),
        email: stripLeadingQuote(get('email')),
        phone: stripLeadingQuote(get('phone')),
        holding: rawHolding === 'with_me' || rawHolding === 'submitted' ? rawHolding : '',
        place: stripLeadingQuote(get('place')),
        department: stripLeadingQuote(get('department')),
        photo: String(get('photo') || ''),
        status: rawStatus === 'returned' || rawStatus === 'hidden' ? rawStatus : 'open',
        createdAt: String(get('createdAt') || ''),
        studentId: stripLeadingQuote(get('studentId')),
        pin: stripLeadingQuote(get('pin')),
        likedBy: stripLeadingQuote(get('likedBy')),
        flags: Number(get('flags')) || 0,
      } satisfies RawRowItem;
    })
    .filter((x) => Boolean(x.id));

  const comments: RawRowComment[] = commentRows
    .map((r, i) => ({
      row: i + 2,
      id: String(r[0] ?? ''),
      itemId: String(r[1] ?? ''),
      name: stripLeadingQuote(r[2] ?? ''),
      text: stripLeadingQuote(r[3] ?? ''),
      createdAt: String(r[4] ?? ''),
      studentId: stripLeadingQuote(r[5] ?? ''),
    }))
    .filter((c) => Boolean(c.id && c.itemId));

  return { info, items, comments };
}

export async function workspaceListItems(
  spreadsheetId: string,
  studentId: string,
  admin: boolean,
  token?: string | null
): Promise<LostFoundItem[]> {
  const { items, comments } = await readRawData(spreadsheetId, token);
  return items
    .filter((x) => admin || x.status !== 'hidden')
    .map((x) => {
      const likesArr = x.likedBy ? x.likedBy.split(',').filter(Boolean) : [];
      const itemComments: ItemComment[] = comments
        .filter((c) => c.itemId === x.id)
        .map((c) => ({
          id: c.id,
          name: c.name,
          text: c.text,
          createdAt: c.createdAt,
          ...(admin ? { studentId: c.studentId } : {}),
        }));

      const out: LostFoundItem = {
        id: x.id,
        type: x.type,
        title: x.title,
        category: x.category,
        description: x.description,
        location: x.location,
        date: x.date,
        name: x.name,
        email: x.email,
        phone: x.phone,
        holding: x.holding,
        place: x.place,
        department: x.department,
        photo: x.photo,
        status: x.status,
        createdAt: x.createdAt,
        likes: likesArr.length,
        liked: Boolean(studentId && likesArr.includes(studentId)),
        comments: itemComments,
      };
      if (admin) {
        out.studentId = x.studentId;
        out.flags = x.flags;
      }
      return out;
    })
    .reverse();
}

async function getOrCreatePhotoFolder(token?: string | null): Promise<string | null> {
  const q = encodeURIComponent(
    "name='Campus Lost & Found Photos' and mimeType='application/vnd.google-apps.folder' and trashed=false"
  );
  const searchRes = await googleFetch(`${DRIVE_BASE}/files?q=${q}&fields=files(id)&pageSize=1`, {}, token);
  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files?.[0]?.id) return String(data.files[0].id);
  }
  const createRes = await googleFetch(
    `${DRIVE_BASE}/files?fields=id`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Campus Lost & Found Photos',
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
    token
  );
  if (!createRes.ok) return null;
  const created = await createRes.json();
  return created.id ? String(created.id) : null;
}

function base64ToBlob(base64: string, mime = 'image/jpeg'): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadPhotoToDrive(base64Jpeg: string, token?: string | null): Promise<string> {
  const folderId = await getOrCreatePhotoFolder(token);
  const metadata: Record<string, unknown> = {
    name: `campus-lf-${Date.now()}.jpg`,
    mimeType: 'image/jpeg',
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', base64ToBlob(base64Jpeg, 'image/jpeg'));

  const res = await googleFetch(DRIVE_UPLOAD, { method: 'POST', body: form }, token);
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not upload the photo to Google Drive.'));
  }
  const file = await res.json();
  const fileId = String(file.id || '');
  if (!fileId) throw new Error('Photo upload did not return a Drive file ID.');

  // Make link-viewable so other students can load the thumbnail
  try {
    await googleFetch(
      `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}/permissions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' }),
      },
      token
    );
  } catch {
    // Non-fatal if organization restricts anyone-with-link sharing
  }

  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
}

export async function trashDrivePhoto(photoUrl: string, token?: string | null): Promise<void> {
  const match = photoUrl.match(/id=([\w-]+)/);
  if (!match) return;
  try {
    await googleFetch(
      `${DRIVE_BASE}/files/${encodeURIComponent(match[1])}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trashed: true }),
      },
      token
    );
  } catch {
    // Ignore if already removed or inaccessible
  }
}

export async function workspaceCreateItem(
  spreadsheetId: string,
  studentId: string,
  payload: CreateItemPayload,
  token?: string | null
): Promise<void> {
  const info = await fetchSheetInfo(spreadsheetId, token);
  let photo = '';
  if (payload.image) {
    photo = await uploadPhotoToDrive(payload.image, token);
  }
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const createdAt = new Date().toISOString();

  const rowValues = ITEM_COLS.map((col) => {
    switch (col) {
      case 'id':
        return id;
      case 'photo':
        return photo;
      case 'status':
        return 'open';
      case 'createdAt':
        return createdAt;
      case 'flags':
        return 0;
      case 'likedBy':
        return '';
      case 'studentId':
        return sanitizeSheetCell(studentId);
      case 'type':
        return sanitizeSheetCell(payload.type);
      case 'title':
        return sanitizeSheetCell(payload.title);
      case 'category':
        return sanitizeSheetCell(payload.category);
      case 'description':
        return sanitizeSheetCell(payload.description);
      case 'location':
        return sanitizeSheetCell(payload.location);
      case 'date':
        return sanitizeSheetCell(payload.date);
      case 'name':
        return sanitizeSheetCell(payload.name);
      case 'email':
        return sanitizeSheetCell(payload.email);
      case 'phone':
        return sanitizeSheetCell(payload.phone);
      case 'holding':
        return sanitizeSheetCell(payload.holding);
      case 'place':
        return sanitizeSheetCell(payload.place);
      case 'department':
        return sanitizeSheetCell(payload.department);
      case 'pin':
        return sanitizeSheetCell(payload.pin);
    }
  });

  const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
    `${quoteSheetName(info.itemsSheetName)}!A1`
  )}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;

  const res = await googleFetch(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [rowValues] }),
    },
    token
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not save the report to Google Sheets.'));
  }
}

async function updateItemCell(
  spreadsheetId: string,
  sheetName: string,
  row: number,
  col: (typeof ITEM_COLS)[number],
  value: string | number,
  token?: string | null
): Promise<void> {
  const colIdx = ITEM_COLS.indexOf(col);
  const range = `${quoteSheetName(sheetName)}!${columnLetter(colIdx)}${row}`;
  const res = await googleFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [[value]] }),
    },
    token
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not update the item in Google Sheets.'));
  }
}

export async function workspaceToggleLike(
  spreadsheetId: string,
  itemId: string,
  studentId: string,
  token?: string | null
): Promise<void> {
  const { info, items } = await readRawData(spreadsheetId, token);
  const item = items.find((x) => x.id === itemId);
  if (!item) throw new Error('Item not found.');
  const likes = item.likedBy ? item.likedBy.split(',').filter(Boolean) : [];
  const next = likes.includes(studentId) ? likes.filter((x) => x !== studentId) : [...likes, studentId];
  await updateItemCell(spreadsheetId, info.itemsSheetName, item.row, 'likedBy', next.join(','), token);
}

export async function workspaceAddComment(
  spreadsheetId: string,
  itemId: string,
  studentId: string,
  name: string,
  text: string,
  token?: string | null
): Promise<void> {
  const { info, items } = await readRawData(spreadsheetId, token);
  const item = items.find((x) => x.id === itemId);
  if (!item || item.status === 'hidden') throw new Error('Item not found.');

  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const row = [
    id,
    itemId,
    sanitizeSheetCell(name),
    sanitizeSheetCell(text),
    new Date().toISOString(),
    sanitizeSheetCell(studentId),
  ];

  const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
    `${quoteSheetName(info.commentsSheetName)}!A1`
  )}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  const res = await googleFetch(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [row] }),
    },
    token
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not post comment.'));
  }
}

export async function workspaceReportItem(
  spreadsheetId: string,
  itemId: string,
  token?: string | null
): Promise<void> {
  const { info, items } = await readRawData(spreadsheetId, token);
  const item = items.find((x) => x.id === itemId);
  if (!item) throw new Error('Item not found.');
  await updateItemCell(spreadsheetId, info.itemsSheetName, item.row, 'flags', item.flags + 1, token);
}

export async function workspaceResolveItem(
  spreadsheetId: string,
  itemId: string,
  pin: string,
  token?: string | null
): Promise<void> {
  const { info, items } = await readRawData(spreadsheetId, token);
  const item = items.find((x) => x.id === itemId);
  if (!item) throw new Error('Item not found.');
  if (String(item.pin).trim() !== String(pin).trim()) {
    throw new Error('Wrong PIN. Please check the 4-digit PIN used when posting.');
  }
  await updateItemCell(spreadsheetId, info.itemsSheetName, item.row, 'status', 'returned', token);
}

export async function workspaceAdminStatus(
  spreadsheetId: string,
  itemId: string,
  status: ItemStatus,
  token?: string | null
): Promise<void> {
  const { info, items } = await readRawData(spreadsheetId, token);
  const item = items.find((x) => x.id === itemId);
  if (!item) throw new Error('Item not found.');
  await updateItemCell(spreadsheetId, info.itemsSheetName, item.row, 'status', status, token);
}

async function deleteRows(
  spreadsheetId: string,
  sheetId: number,
  rowsOneIndexedDescending: number[],
  token?: string | null
): Promise<void> {
  if (rowsOneIndexedDescending.length === 0) return;
  const requests = rowsOneIndexedDescending
    .sort((a, b) => b - a)
    .map((row) => ({
      deleteDimension: {
        range: {
          sheetId,
          dimension: 'ROWS',
          startIndex: row - 1,
          endIndex: row,
        },
      },
    }));

  const res = await googleFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests }),
    },
    token
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Could not delete rows from Google Sheets.'));
  }
}

export async function workspaceAdminDeleteItem(
  spreadsheetId: string,
  itemId: string,
  token?: string | null
): Promise<void> {
  const { info, items, comments } = await readRawData(spreadsheetId, token);
  const item = items.find((x) => x.id === itemId);
  if (!item) throw new Error('Item not found.');

  if (item.photo) {
    await trashDrivePhoto(item.photo, token);
  }
  const commentRows = comments.filter((c) => c.itemId === item.id).map((c) => c.row);
  if (commentRows.length > 0) {
    await deleteRows(spreadsheetId, info.commentsSheetId, commentRows, token);
  }
  await deleteRows(spreadsheetId, info.itemsSheetId, [item.row], token);
}

export async function workspaceAdminDeleteComment(
  spreadsheetId: string,
  commentId: string,
  token?: string | null
): Promise<void> {
  const { info, comments } = await readRawData(spreadsheetId, token);
  const comment = comments.find((c) => c.id === commentId);
  if (!comment) throw new Error('Comment not found.');
  await deleteRows(spreadsheetId, info.commentsSheetId, [comment.row], token);
}
