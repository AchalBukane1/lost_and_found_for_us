import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  clearCachedToken,
  googleLogout,
  googleSignIn,
  initAuth,
} from './lib/googleAuth';
import {
  AuthExpiredError,
  createCampusSpreadsheet,
  listAppSpreadsheets,
  verifySpreadsheet,
  workspaceAdminDeleteComment,
  workspaceAdminDeleteItem,
  workspaceAdminStatus,
  workspaceAddComment,
  workspaceCreateItem,
  workspaceListItems,
  workspaceReportItem,
  workspaceResolveItem,
  workspaceToggleLike,
} from './lib/workspaceApi';
import { APPS_SCRIPT_API_URL, appsScriptApi } from './lib/appsScriptApi';
import {
  enqueueAction,
  getLastSyncTime,
  loadCachedItems,
  loadConnectedSheet,
  loadOfflineQueue,
  loadSessionStudentId,
  saveCachedItems,
  saveConnectedSheet,
  saveOfflineQueue,
  saveSessionStudentId,
} from './lib/offlineStore';
import { useTheme } from './hooks/useTheme';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  BackendMode,
  ConfirmRequest,
  CreateItemPayload,
  ItemStatus,
  ItemType,
  LostFoundItem,
  QueuedAction,
  SheetMetadata,
  ToastMessage,
} from './types';
import { buildShareUrl, copyToClipboard } from './utils/helpers';
import { ConnectScreen } from './components/ConnectScreen';
import { LoginScreen } from './components/LoginScreen';
import { StudentHome } from './components/StudentHome';
import { AdminPanel } from './components/AdminPanel';
import { ItemDetailsModal } from './components/ItemDetailsModal';
import { ReportFormModal } from './components/ReportFormModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastStack } from './components/ToastStack';
import { PhotoLightbox } from './components/PhotoLightbox';
import { BrandMark } from './components/BrandMark';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-[#F6F8FA] dark:bg-[#0D131B] text-center space-y-4">
          <BrandMark />
          <h1 className="text-xl font-bold text-[#172230] dark:text-white">
            Something went wrong
          </h1>
          <p className="text-sm text-[#5A6B80] dark:text-slate-400 max-w-sm">
            Please reload the app to recover your session. Your cached items remain saved locally.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[46px] px-6 rounded-2xl bg-[#4A6FA5] text-white text-sm font-semibold"
          >
            Reload app
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function parseHash(): { isAdminHash: boolean; itemId: string | null } {
  const hash = window.location.hash || '';
  if (hash === '#admin') return { isAdminHash: true, itemId: null };
  if (hash.startsWith('#item-')) {
    return { isAdminHash: false, itemId: decodeURIComponent(hash.slice(6)) };
  }
  return { isAdminHash: false, itemId: null };
}

function CampusLostAndFoundApp() {
  const { isDark, toggleDark } = useTheme();
  const isOnline = useOnlineStatus();

  // Auth & Workspace connection state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [backendMode, setBackendMode] = useState<BackendMode>('workspace');
  const [forceAppsScript, setForceAppsScript] = useState(false);

  // Google Sheet picker state
  const [connectedSheet, setConnectedSheet] = useState<SheetMetadata | null>(() => loadConnectedSheet());
  const [availableSheets, setAvailableSheets] = useState<SheetMetadata[]>([]);
  const [loadingSheets, setLoadingSheets] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  // Student / Admin session
  const [studentId, setStudentId] = useState<string | null>(() => loadSessionStudentId());
  const [isAdminView, setIsAdminView] = useState(false);
  const [adminKey, setAdminKey] = useState<string>(''); // memory only!
  const [initialAdminMode, setInitialAdminMode] = useState(false);

  // Data state
  const [items, setItems] = useState<LostFoundItem[]>(() => loadCachedItems());
  const [adminItems, setAdminItems] = useState<LostFoundItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(() => getLastSyncTime());
  const [offlineQueue, setOfflineQueue] = useState<QueuedAction[]>(() => loadOfflineQueue());
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [likingIds, setLikingIds] = useState<Set<string>>(new Set());

  // Modals & UI feedback
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pendingDeepLinkItemId, setPendingDeepLinkItemId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<ItemType>('lost');
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{ src: string; title: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const reqSeqRef = useRef(0);
  const adminSeqRef = useRef(0);

  const pushToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Track hash routes (#admin and #item-ID)
  useEffect(() => {
    const syncHash = () => {
      const { isAdminHash, itemId } = parseHash();
      if (isAdminHash) setInitialAdminMode(true);
      if (itemId) setPendingDeepLinkItemId(itemId);
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearCachedToken();
    setToken(null);
    setNeedsAuth(true);
    setIsAdminView(false);
    setAdminKey('');
    setAuthNotice('Your Google session expired. Please sign in again to continue syncing.');
  }, []);

  const loadSheets = useCallback(
    async (explicitToken?: string | null) => {
      setLoadingSheets(true);
      setSheetError(null);
      try {
        const list = await listAppSpreadsheets(explicitToken ?? token);
        setAvailableSheets(list);
      } catch (err) {
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
          return;
        }
        setSheetError(err instanceof Error ? err.message : 'Could not load Google Sheets.');
      } finally {
        setLoadingSheets(false);
      }
    },
    [token, handleAuthExpired]
  );

  // Load sheets right after signing in if none connected yet
  useEffect(() => {
    if (backendMode === 'workspace' && !needsAuth && token && !connectedSheet) {
      loadSheets(token);
    }
  }, [backendMode, needsAuth, token, connectedSheet, loadSheets]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setBackendMode('workspace');
      setForceAppsScript(false);
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      pushToast('Connected to Google Drive and Google Sheets', 'success');
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await googleLogout();
    setToken(null);
    setUser(null);
    setNeedsAuth(true);
    setIsAdminView(false);
    setAdminKey('');
    setStudentId(null);
    saveSessionStudentId(null);
    pushToast('Signed out of Google', 'info');
  };

  const handleCreateSheet = async (title: string) => {
    try {
      const sheet = await createCampusSpreadsheet(title, token);
      setConnectedSheet(sheet);
      saveConnectedSheet(sheet);
      pushToast(`Created "${sheet.title}"`, 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    }
  };

  const handleConnectSheetById = async (spreadsheetId: string) => {
    try {
      const sheet = await verifySpreadsheet(spreadsheetId, token);
      setConnectedSheet(sheet);
      saveConnectedSheet(sheet);
      pushToast(`Connected "${sheet.title}"`, 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    }
  };

  // Fetch student items (ignores stale responses)
  const fetchItems = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!studentId) return;
      if (!isOnline) return;
      if (backendMode === 'workspace' && (!connectedSheet || !token)) return;
      if (backendMode === 'apps_script' && !APPS_SCRIPT_API_URL) return;

      const seq = ++reqSeqRef.current;
      if (!opts?.silent) setLoadingItems(true);
      setItemsError(null);

      try {
        const fetched =
          backendMode === 'workspace'
            ? await workspaceListItems(connectedSheet!.spreadsheetId, studentId, false, token)
            : await appsScriptApi.list(studentId);
        if (seq !== reqSeqRef.current) return;
        setItems(fetched);
        saveCachedItems(fetched);
        setLastSync(new Date().toISOString());
      } catch (err) {
        if (seq !== reqSeqRef.current) return;
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
          return;
        }
        if (!opts?.silent) {
          setItemsError(err instanceof Error ? err.message : 'Could not load items.');
        }
      } finally {
        if (seq === reqSeqRef.current) setLoadingItems(false);
      }
    },
    [studentId, isOnline, backendMode, connectedSheet, token, handleAuthExpired]
  );

  // Fetch admin items
  const fetchAdminItems = useCallback(
    async (keyOverride?: string, opts?: { silent?: boolean }) => {
      const key = keyOverride ?? adminKey;
      if (!isOnline) return;
      if (backendMode === 'workspace' && (!connectedSheet || !token)) return;
      if (backendMode === 'apps_script' && (!APPS_SCRIPT_API_URL || !key)) return;

      const seq = ++adminSeqRef.current;
      if (!opts?.silent) setLoadingItems(true);
      setItemsError(null);

      try {
        const fetched =
          backendMode === 'workspace'
            ? await workspaceListItems(connectedSheet!.spreadsheetId, studentId || 'ADMIN', true, token)
            : await appsScriptApi.adminList(key);
        if (seq !== adminSeqRef.current) return;
        setAdminItems(fetched);
      } catch (err) {
        if (seq !== adminSeqRef.current) return;
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
          return;
        }
        if (!opts?.silent) {
          setItemsError(err instanceof Error ? err.message : 'Could not load admin data.');
        }
        throw err;
      } finally {
        if (seq === adminSeqRef.current) setLoadingItems(false);
      }
    },
    [adminKey, isOnline, backendMode, connectedSheet, token, studentId, handleAuthExpired]
  );

  // Initial fetch after login
  useEffect(() => {
    if (!studentId || isAdminView) return;
    if (backendMode === 'workspace' && (needsAuth || !connectedSheet || !token)) return;
    fetchItems();
  }, [studentId, isAdminView, backendMode, needsAuth, connectedSheet, token, fetchItems]);

  // 30-second auto-refresh ONLY while tab is visible & online
  useEffect(() => {
    if (!studentId && !isAdminView) return;
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      if (isAdminView) {
        fetchAdminItems(undefined, { silent: true }).catch(() => {});
      } else {
        fetchItems({ silent: true });
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, [studentId, isAdminView, fetchItems, fetchAdminItems]);

  // Deep-link landing once logged in & items loaded
  useEffect(() => {
    if (!pendingDeepLinkItemId || !studentId || isAdminView) return;
    const found = items.find((i) => i.id === pendingDeepLinkItemId);
    if (found) {
      setSelectedItemId(found.id);
      setPendingDeepLinkItemId(null);
    }
  }, [pendingDeepLinkItemId, studentId, isAdminView, items]);

  // Offline queue sync processor
  const flushOfflineQueue = useCallback(async () => {
    const queue = loadOfflineQueue();
    if (queue.length === 0 || !isOnline || syncingQueue) return;
    if (backendMode === 'workspace' && (!connectedSheet || !token)) return;

    setSyncingQueue(true);
    const remaining: QueuedAction[] = [];
    let synced = 0;

    for (const action of queue) {
      try {
        if (backendMode === 'workspace') {
          if (action.kind === 'like') {
            await workspaceToggleLike(connectedSheet!.spreadsheetId, action.itemId, action.studentId, token);
          } else if (action.kind === 'comment') {
            await workspaceAddComment(
              connectedSheet!.spreadsheetId,
              action.itemId,
              action.studentId,
              action.name,
              action.text,
              token
            );
          } else if (action.kind === 'report') {
            await workspaceReportItem(connectedSheet!.spreadsheetId, action.itemId, token);
          } else if (action.kind === 'create') {
            await workspaceCreateItem(connectedSheet!.spreadsheetId, action.studentId, action.payload, token);
          }
        } else {
          if (action.kind === 'like') {
            await appsScriptApi.like(action.studentId, action.itemId);
          } else if (action.kind === 'comment') {
            await appsScriptApi.comment(action.studentId, action.itemId, action.name, action.text);
          } else if (action.kind === 'report') {
            await appsScriptApi.report(action.studentId, action.itemId);
          } else if (action.kind === 'create') {
            await appsScriptApi.create(action.studentId, action.payload);
          }
        }
        synced++;
      } catch (err) {
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
          remaining.push(action);
          break;
        }
        remaining.push(action);
      }
    }

    saveOfflineQueue(remaining);
    setOfflineQueue(remaining);
    setSyncingQueue(false);
    if (synced > 0) {
      pushToast(`Synced ${synced} offline update${synced === 1 ? '' : 's'}`, 'success');
      fetchItems({ silent: true });
    }
  }, [isOnline, syncingQueue, backendMode, connectedSheet, token, handleAuthExpired, pushToast, fetchItems]);

  // Automatically flush offline queue when connectivity returns
  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && studentId) {
      flushOfflineQueue();
    }
  }, [isOnline, offlineQueue.length, studentId, flushOfflineQueue]);

  // Auth handlers
  const handleStudentLogin = async (sid: string): Promise<{ isAdmin: boolean }> => {
    if (backendMode === 'apps_script') {
      const res = await appsScriptApi.login(sid);
      if (res.isAdmin) return { isAdmin: true };
    }
    setStudentId(sid);
    saveSessionStudentId(sid);
    return { isAdmin: false };
  };

  const handleAdminLogin = async (password: string) => {
    if (backendMode === 'workspace') {
      await fetchAdminItems('', { silent: false });
      setAdminKey('');
      setIsAdminView(true);
      window.location.hash = '#admin';
      return;
    }
    await fetchAdminItems(password, { silent: false });
    setAdminKey(password);
    setIsAdminView(true);
    window.location.hash = '#admin';
  };

  const handleLogout = () => {
    setStudentId(null);
    saveSessionStudentId(null);
    setIsAdminView(false);
    setAdminKey('');
    setSelectedItemId(null);
    if (window.location.hash === '#admin') {
      window.location.hash = '';
    }
    pushToast('Signed out', 'info');
  };

  // Student item mutations
  const handleLike = async (item: LostFoundItem) => {
    if (!studentId || likingIds.has(item.id)) return;
    setLikingIds((prev) => new Set(prev).add(item.id));

    // Optimistic update
    const nextLiked = !item.liked;
    const nextItems = items.map((x) =>
      x.id === item.id
        ? { ...x, liked: nextLiked, likes: Math.max(0, x.likes + (nextLiked ? 1 : -1)) }
        : x
    );
    setItems(nextItems);
    saveCachedItems(nextItems);

    if (!isOnline) {
      const nextQ = enqueueAction({
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        kind: 'like',
        itemId: item.id,
        studentId,
      });
      setOfflineQueue(nextQ);
      setLikingIds((prev) => {
        const s = new Set(prev);
        s.delete(item.id);
        return s;
      });
      pushToast('Saved offline — will sync when connected', 'warning');
      return;
    }

    try {
      if (backendMode === 'workspace') {
        await workspaceToggleLike(connectedSheet!.spreadsheetId, item.id, studentId, token);
      } else {
        await appsScriptApi.like(studentId, item.id);
      }
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        pushToast(err instanceof Error ? err.message : 'Could not update like', 'error');
        setItems(items);
        saveCachedItems(items);
      }
    } finally {
      setLikingIds((prev) => {
        const s = new Set(prev);
        s.delete(item.id);
        return s;
      });
    }
  };

  const handleShare = async (item: LostFoundItem) => {
    const url = buildShareUrl(item.id);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Campus Lost & Found: ${item.title}`,
          text: `${item.type === 'found' ? 'Found' : 'Lost'} near ${item.location}`,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard copy if user dismissed or blocked
      }
    }
    const ok = await copyToClipboard(url);
    pushToast(ok ? 'Link copied to clipboard' : 'Could not copy link', ok ? 'success' : 'error');
  };

  const handleComment = async (itemId: string, name: string, text: string) => {
    if (!studentId) return;
    const optimisticComment = {
      id: `local-${Date.now()}`,
      name,
      text,
      createdAt: new Date().toISOString(),
    };
    const nextItems = items.map((x) =>
      x.id === itemId ? { ...x, comments: [...x.comments, optimisticComment] } : x
    );

    if (!isOnline) {
      setItems(nextItems);
      saveCachedItems(nextItems);
      setOfflineQueue(
        enqueueAction({
          id: `${Date.now()}`,
          createdAt: new Date().toISOString(),
          kind: 'comment',
          itemId,
          name,
          text,
          studentId,
        })
      );
      pushToast('Comment queued offline', 'warning');
      return;
    }

    try {
      if (backendMode === 'workspace') {
        await workspaceAddComment(connectedSheet!.spreadsheetId, itemId, studentId, name, text, token);
      } else {
        await appsScriptApi.comment(studentId, itemId, name, text);
      }
      setItems(nextItems);
      saveCachedItems(nextItems);
      pushToast('Comment posted', 'success');
      fetchItems({ silent: true });
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    }
  };

  const handleReportPost = (item: LostFoundItem) => {
    setConfirmRequest({
      title: 'Report this post?',
      message: `Flag "${item.title}" for review by a campus administrator?`,
      confirmLabel: 'Report post',
      tone: 'warning',
      onConfirm: async () => {
        if (!studentId) return;
        if (!isOnline) {
          setOfflineQueue(
            enqueueAction({
              id: `${Date.now()}`,
              createdAt: new Date().toISOString(),
              kind: 'report',
              itemId: item.id,
              studentId,
            })
          );
          pushToast('Report queued offline', 'warning');
          return;
        }
        try {
          if (backendMode === 'workspace') {
            await workspaceReportItem(connectedSheet!.spreadsheetId, item.id, token);
          } else {
            await appsScriptApi.report(studentId, item.id);
          }
          pushToast('Post reported for admin review', 'success');
        } catch (err) {
          if (err instanceof AuthExpiredError) {
            handleAuthExpired();
            return;
          }
          pushToast(err instanceof Error ? err.message : 'Could not report post', 'error');
        }
      },
    });
  };

  const handleResolve = async (item: LostFoundItem, pin: string) => {
    if (!studentId) return;
    if (!isOnline) {
      throw new Error('Reconnect to verify the PIN and mark this item returned.');
    }
    try {
      if (backendMode === 'workspace') {
        await workspaceResolveItem(connectedSheet!.spreadsheetId, item.id, pin, token);
      } else {
        await appsScriptApi.resolve(studentId, item.id, pin);
      }
      const nextItems = items.map((x) => (x.id === item.id ? { ...x, status: 'returned' as ItemStatus } : x));
      setItems(nextItems);
      saveCachedItems(nextItems);
      pushToast('Item marked as returned', 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    }
  };

  const handleNotifyPoster = async (
    item: LostFoundItem,
    name: string,
    email: string,
    text: string
  ) => {
    if (!studentId) return;
    await appsScriptApi.notify(studentId, item.id, name, email, text);
    pushToast('Notification email sent', 'success');
  };

  const handleCreateReport = async (payload: CreateItemPayload, previewUrl: string) => {
    if (!studentId) return;
    const tempId = `temp-${Date.now()}`;

    if (!isOnline) {
      const optimistic: LostFoundItem = {
        id: tempId,
        type: payload.type,
        title: payload.title,
        category: payload.category,
        description: payload.description,
        location: payload.location,
        date: payload.date,
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        holding: payload.holding,
        place: payload.place,
        department: payload.department,
        photo: previewUrl,
        status: 'open',
        createdAt: new Date().toISOString(),
        likes: 0,
        liked: false,
        comments: [],
        pendingSync: true,
      };
      const next = [optimistic, ...items];
      setItems(next);
      saveCachedItems(next);
      setOfflineQueue(
        enqueueAction({
          id: `${Date.now()}`,
          createdAt: new Date().toISOString(),
          kind: 'create',
          payload,
          studentId,
          tempId,
        })
      );
      pushToast('Saved offline — will upload when connected', 'warning');
      return;
    }

    try {
      if (backendMode === 'workspace') {
        await workspaceCreateItem(connectedSheet!.spreadsheetId, studentId, payload, token);
      } else {
        await appsScriptApi.create(studentId, payload);
      }
      pushToast('Report posted to Campus Lost & Found', 'success');
      fetchItems();
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    }
  };

  // Admin actions
  const handleAdminStatus = async (item: LostFoundItem, status: ItemStatus) => {
    try {
      if (backendMode === 'workspace') {
        await workspaceAdminStatus(connectedSheet!.spreadsheetId, item.id, status, token);
      } else {
        await appsScriptApi.adminStatus(adminKey, item.id, status);
      }
      setAdminItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, status } : x)));
      pushToast(`Status updated to ${status}`, 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      pushToast(err instanceof Error ? err.message : 'Could not update status', 'error');
    }
  };

  const handleAdminDeleteItem = async (item: LostFoundItem) => {
    try {
      if (backendMode === 'workspace') {
        await workspaceAdminDeleteItem(connectedSheet!.spreadsheetId, item.id, token);
      } else {
        await appsScriptApi.adminDelete(adminKey, item.id);
      }
      setAdminItems((prev) => prev.filter((x) => x.id !== item.id));
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      pushToast('Post deleted', 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      pushToast(err instanceof Error ? err.message : 'Could not delete post', 'error');
    }
  };

  const handleAdminDeleteComment = async (commentId: string) => {
    try {
      if (backendMode === 'workspace') {
        await workspaceAdminDeleteComment(connectedSheet!.spreadsheetId, commentId, token);
      } else {
        await appsScriptApi.adminDeleteComment(adminKey, commentId);
      }
      setAdminItems((prev) =>
        prev.map((x) => ({ ...x, comments: x.comments.filter((c) => c.id !== commentId) }))
      );
      pushToast('Comment deleted', 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      pushToast(err instanceof Error ? err.message : 'Could not delete comment', 'error');
    }
  };

  const handleOpenAdminFromHome = () => {
    if (backendMode === 'workspace') {
      handleAdminLogin('').catch((err) => {
        pushToast(err instanceof Error ? err.message : 'Could not open admin panel', 'error');
      });
    } else {
      setStudentId(null);
      saveSessionStudentId(null);
      setInitialAdminMode(true);
      window.location.hash = '#admin';
    }
  };

  const selectedItem = selectedItemId ? items.find((i) => i.id === selectedItemId) ?? null : null;

  // 1. Checking Firebase auth state
  if (isCheckingAuth && !forceAppsScript) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F6F8FA] dark:bg-[#0D131B] gap-4">
        <BrandMark />
        <div className="w-6 h-6 rounded-full border-2 border-[#4A6FA5] border-t-transparent animate-spin" />
      </div>
    );
  }

  // 2. Signed-out Workspace connect screen OR post-Google Sheet selector
  if (!forceAppsScript && (needsAuth || !connectedSheet)) {
    return (
      <>
        <ConnectScreen
          isDark={isDark}
          onToggleTheme={toggleDark}
          isSignedIn={!needsAuth && Boolean(token)}
          userEmail={user?.email}
          isSigningIn={isSigningIn}
          authNotice={authNotice}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          sheets={availableSheets}
          loadingSheets={loadingSheets}
          sheetError={sheetError}
          onRefreshSheets={() => loadSheets(token)}
          onCreateSheet={handleCreateSheet}
          onSelectSheet={(sheet) => {
            setConnectedSheet(sheet);
            saveConnectedSheet(sheet);
            pushToast(`Connected "${sheet.title}"`, 'success');
          }}
          onConnectById={handleConnectSheetById}
          hasAppsScriptUrl={Boolean(APPS_SCRIPT_API_URL)}
          onUseAppsScript={() => {
            setBackendMode('apps_script');
            setForceAppsScript(true);
          }}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // 3. Admin Panel
  if (isAdminView) {
    return (
      <>
        <AdminPanel
          items={adminItems}
          loading={loadingItems}
          error={itemsError}
          isDark={isDark}
          onToggleTheme={toggleDark}
          connectedSheet={backendMode === 'workspace' ? connectedSheet : null}
          onRefresh={() => fetchAdminItems().catch(() => {})}
          onUpdateStatus={handleAdminStatus}
          onDeleteItem={handleAdminDeleteItem}
          onDeleteComment={handleAdminDeleteComment}
          onConfirm={setConfirmRequest}
          onNotify={pushToast}
          onZoom={(src, title) => setPhotoPreview({ src, title })}
          onLogout={() => {
            setIsAdminView(false);
            setAdminKey('');
            window.location.hash = '';
          }}
        />
        <ConfirmModal request={confirmRequest} onClose={() => setConfirmRequest(null)} />
        <PhotoLightbox photo={photoPreview} onClose={() => setPhotoPreview(null)} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // 4. BT ID / Admin login
  if (!studentId) {
    return (
      <>
        <LoginScreen
          mode={backendMode}
          isDark={isDark}
          onToggleTheme={toggleDark}
          connectedSheet={backendMode === 'workspace' ? connectedSheet : null}
          onChangeSheet={
            backendMode === 'workspace'
              ? () => {
                  setConnectedSheet(null);
                  saveConnectedSheet(null);
                }
              : undefined
          }
          onGoogleSignOut={backendMode === 'workspace' ? handleGoogleSignOut : undefined}
          onStudentLogin={handleStudentLogin}
          onAdminLogin={handleAdminLogin}
          initialAdminMode={initialAdminMode}
          pendingItemNotice={Boolean(pendingDeepLinkItemId)}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // 5. Student Home Screen
  return (
    <>
      <StudentHome
        items={items}
        loading={loadingItems}
        error={itemsError}
        isOnline={isOnline}
        queuedCount={offlineQueue.length}
        syncingQueue={syncingQueue}
        lastSync={lastSync}
        isDark={isDark}
        onToggleTheme={toggleDark}
        connectedSheet={backendMode === 'workspace' ? connectedSheet : null}
        onChangeSheet={
          backendMode === 'workspace'
            ? () =>
                setConfirmRequest({
                  title: 'Switch Google Sheet?',
                  message: 'Return to the sheet selector to connect or create a different Google Sheet.',
                  confirmLabel: 'Switch Sheet',
                  onConfirm: () => {
                    setConnectedSheet(null);
                    saveConnectedSheet(null);
                    setItems([]);
                    saveCachedItems([]);
                  },
                })
            : undefined
        }
        onOpenAdmin={handleOpenAdminFromHome}
        onLogout={handleLogout}
        onRefresh={() => fetchItems()}
        onSyncQueue={flushOfflineQueue}
        onOpenReport={(t) => {
          setReportType(t);
          setReportOpen(true);
        }}
        onOpenItem={(item) => {
          setSelectedItemId(item.id);
          window.history.replaceState(null, '', `#item-${encodeURIComponent(item.id)}`);
        }}
        onLike={handleLike}
        onShare={handleShare}
        onZoom={(src, title) => setPhotoPreview({ src, title })}
        likingIds={likingIds}
      />

      <ItemDetailsModal
        item={selectedItem}
        allItems={items}
        onClose={() => {
          setSelectedItemId(null);
          if (window.location.hash.startsWith('#item-')) {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
        onSelectItem={(match) => setSelectedItemId(match.id)}
        onLike={handleLike}
        onShare={handleShare}
        onComment={handleComment}
        onReport={handleReportPost}
        onResolve={handleResolve}
        onNotify={handleNotifyPoster}
        onZoom={(src, title) => setPhotoPreview({ src, title })}
        supportsServerNotify={backendMode === 'apps_script'}
      />

      <ReportFormModal
        open={reportOpen}
        initialType={reportType}
        backendMode={backendMode}
        onClose={() => setReportOpen(false)}
        onSubmit={handleCreateReport}
      />

      <ConfirmModal request={confirmRequest} onClose={() => setConfirmRequest(null)} />
      <PhotoLightbox photo={photoPreview} onClose={() => setPhotoPreview(null)} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusLostAndFoundApp />
    </ErrorBoundary>
  );
}
