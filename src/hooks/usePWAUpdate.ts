import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { supabase } from '../lib/supabase';
import {
  AppUpdateRecord,
  CURRENT_APP_BUILD_TIME,
  CURRENT_APP_VERSION,
  isNewerVersion,
} from '../version';

const SEEN_VERSION_STORAGE_KEY = 'karar_matab_seen_app_version';
const DISMISSED_VERSION_STORAGE_KEY = 'karar_matab_dismissed_update_version';
const NOTIFIED_VERSION_STORAGE_KEY = 'karar_matab_notified_update_version';
const VERSION_CHECK_INTERVAL_MS = 60 * 1000;

function readStoredVersion(): string {
  try {
    return localStorage.getItem(SEEN_VERSION_STORAGE_KEY) || CURRENT_APP_VERSION;
  } catch {
    return CURRENT_APP_VERSION;
  }
}

function saveSeenVersion(version: string) {
  try {
    localStorage.setItem(SEEN_VERSION_STORAGE_KEY, version);
    localStorage.removeItem(DISMISSED_VERSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function getDismissedVersion(): string {
  try {
    return sessionStorage.getItem(DISMISSED_VERSION_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function saveDismissedVersion(version: string) {
  try {
    sessionStorage.setItem(DISMISSED_VERSION_STORAGE_KEY, version);
  } catch {
    // ignore storage errors
  }
}

export interface ReceivedPushItem {
  id: string;
  title: string;
  body: string;
  url: string;
  version?: string;
  receivedAt: string;
  read?: boolean;
}

export function usePWAUpdate() {
  const [swNeedRefresh, setSwNeedRefresh] = useState(false);
  const [remoteUpdate, setRemoteUpdate] = useState<AppUpdateRecord | null>(null);
  const [buildUpdateVersion, setBuildUpdateVersion] = useState<string | null>(null);
  const [updatesHistory, setUpdatesHistory] = useState<AppUpdateRecord[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [dismissedVersion, setDismissedVersion] = useState<string>(() => getDismissedVersion());
  const [livePushAlerts, setLivePushAlerts] = useState<ReceivedPushItem[]>([]);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const reloadingRef = useRef(false);
  const notifiedVersionsRef = useRef<Set<string>>(new Set());

  const activeInstalledVersion = readStoredVersion();

  const notifyVersionDetected = useCallback(
    (nextVersion: string, title?: string, body?: string, url = '/updates') => {
      const clean = (nextVersion || '').replace(/^v/i, '').trim();
      if (!clean || clean === 'latest') return;
      if (notifiedVersionsRef.current.has(clean)) return;
      try {
        if (sessionStorage.getItem(NOTIFIED_VERSION_STORAGE_KEY) === clean) {
          notifiedVersionsRef.current.add(clean);
          return;
        }
        sessionStorage.setItem(NOTIFIED_VERSION_STORAGE_KEY, clean);
      } catch {
        // ignore storage errors
      }
      notifiedVersionsRef.current.add(clean);

      const notifTitle = title || `New Update v${clean} Available!`;
      const notifBody =
        body || `Karar Matab updated to v${clean}. Tap to install the latest features.`;

      // Push into in-app header notification bell automatically
      setLivePushAlerts((prev) => {
        if (prev.some((p) => p.version === clean)) return prev;
        return [
          {
            id: `auto-upd-${clean}-${Date.now()}`,
            title: notifTitle,
            body: notifBody,
            url,
            version: clean,
            receivedAt: new Date().toISOString(),
            read: false,
          },
          ...prev.slice(0, 19),
        ];
      });

      // Fire native browser Notification automatically when user granted permission
      try {
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(notifTitle, {
            body: notifBody,
            icon: '/pwa-192x192.png',
            tag: `karar-update-${clean}`,
          });
        }
      } catch {
        // ignore restricted frame notification errors
      }
    },
    []
  );

  const fetchUpdatesHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/updates', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { updates?: AppUpdateRecord[] };
        if (Array.isArray(data.updates)) {
          setUpdatesHistory(data.updates);
          const latest = data.updates[0];
          if (latest && latest.version && isNewerVersion(latest.version, readStoredVersion())) {
            setRemoteUpdate(latest);
          }
          return data.updates;
        }
      }
    } catch {
      // Fallback to direct Supabase read if API server unreachable
    }

    if (supabase) {
      try {
        const { data } = await supabase
          .from('app_updates')
          .select('*')
          .eq('is_published', true)
          .order('published_at', { ascending: false })
          .limit(30);
        if (Array.isArray(data)) {
          const mapped: AppUpdateRecord[] = data.map((row: Record<string, unknown>) => ({
            id: String(row.id || ''),
            version: String(row.version || '1.0.0'),
            title: String(row.title || 'App Update'),
            description: String(row.description || ''),
            releaseNotes: String(row.release_notes || ''),
            targetUrl: String(row.target_url || '/updates'),
            isPublished: Boolean(row.is_published ?? true),
            pushSentCount: Number(row.push_sent_count || 0),
            pushFailedCount: Number(row.push_failed_count || 0),
            publishedBy: String(row.published_by || 'Karar Matab'),
            publishedAt: String(row.published_at || row.created_at || new Date().toISOString()),
            createdAt: String(row.created_at || new Date().toISOString()),
          }));
          setUpdatesHistory(mapped);
          const latest = mapped[0];
          if (latest && isNewerVersion(latest.version, readStoredVersion())) {
            setRemoteUpdate(latest);
          }
          return mapped;
        }
      } catch {
        // ignore if table not migrated yet
      }
    }
    return [];
  }, []);

  const checkForUpdate = useCallback(async () => {
    let foundUpdate = false;

    // 1. Trigger Service Worker update check if registered
    try {
      const reg = registrationRef.current || (await navigator.serviceWorker?.getRegistration?.());
      if (reg) {
        await reg.update();
        if (reg.waiting) {
          setSwNeedRefresh(true);
          foundUpdate = true;
        }
      }
    } catch {
      // ignore SW update check failures offline
    }

    // 2. Check /version.json directly (cache-busted) to detect freshly deployed builds
    try {
      const vRes = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (vRes.ok) {
        const meta = (await vRes.json()) as { version?: string; buildTime?: string };
        const hasNewerSemver = meta.version && isNewerVersion(meta.version, readStoredVersion());
        const hasNewerBuild =
          Boolean(CURRENT_APP_BUILD_TIME) &&
          Boolean(meta.buildTime) &&
          meta.buildTime !== CURRENT_APP_BUILD_TIME &&
          new Date(meta.buildTime!).getTime() > new Date(CURRENT_APP_BUILD_TIME).getTime();

        if (hasNewerSemver || hasNewerBuild) {
          const detectedVersion = meta.version || `${CURRENT_APP_VERSION}+`;
          setBuildUpdateVersion(detectedVersion);
          if (meta.version) {
            notifyVersionDetected(meta.version);
          }
          foundUpdate = true;
        }
      }
    } catch {
      // offline or preview route unavailable
    }

    // 3. Check latest published release in backend / Supabase
    const list = await fetchUpdatesHistory();
    if (list[0] && isNewerVersion(list[0].version, readStoredVersion())) {
      setRemoteUpdate(list[0]);
      notifyVersionDetected(
        list[0].version,
        `🎉 ${list[0].title} (v${list[0].version})`,
        list[0].description,
        list[0].targetUrl || '/updates'
      );
      foundUpdate = true;
    }

    return foundUpdate;
  }, [fetchUpdatesHistory, notifyVersionDetected]);

  // Register custom Service Worker in controlled prompt mode
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setSwNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          registrationRef.current = registration;
          if (registration.waiting) {
            setSwNeedRefresh(true);
          }
        }
      },
      onRegisterError() {
        // Fail silently when running in restricted preview frames
      },
    });
    updateSWRef.current = updateSW;

    // Listen for controllerchange so once SKIP_WAITING completes we reload smoothly once
    const handleControllerChange = () => {
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    // Listen for push notifications broadcast from our Service Worker to open tabs
    const handleSwMessage = (event: MessageEvent) => {
      const msg = event.data as { type?: string; payload?: ReceivedPushItem } | undefined;
      if (msg?.type === 'PUSH_RECEIVED' && msg.payload) {
        setLivePushAlerts((prev) => [
          {
            ...msg.payload!,
            id: `push-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            read: false,
          },
          ...prev.slice(0, 19),
        ]);
        void fetchUpdatesHistory();
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [fetchUpdatesHistory]);

  // Periodic & lifecycle update checks (startup, tab focus, reconnect, 5m interval)
  useEffect(() => {
    void checkForUpdate();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate();
      }
    }, VERSION_CHECK_INTERVAL_MS);

    const onFocus = () => {
      void checkForUpdate();
    };
    const onOnline = () => {
      void checkForUpdate();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
    };
  }, [checkForUpdate]);

  // Instant Supabase Realtime detection when admin publishes a new update
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('karar-app-updates-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'app_updates' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row || row.is_published === false) return;
          const next: AppUpdateRecord = {
            id: String(row.id || `upd-${Date.now()}`),
            version: String(row.version || CURRENT_APP_VERSION),
            title: String(row.title || 'New Update Available!'),
            description: String(row.description || 'A new version of Karar Matab is available.'),
            releaseNotes: String(row.release_notes || ''),
            targetUrl: String(row.target_url || '/updates'),
            isPublished: true,
            pushSentCount: Number(row.push_sent_count || 0),
            pushFailedCount: Number(row.push_failed_count || 0),
            publishedBy: String(row.published_by || 'Karar Matab'),
            publishedAt: String(row.published_at || new Date().toISOString()),
            createdAt: String(row.created_at || new Date().toISOString()),
          };
          setUpdatesHistory((prev) => [next, ...prev.filter((u) => u.id !== next.id)]);
          if (isNewerVersion(next.version, readStoredVersion())) {
            setDismissedVersion('');
            setRemoteUpdate(next);
            notifyVersionDetected(
              next.version,
              `🎉 ${next.title} (v${next.version})`,
              next.description,
              next.targetUrl || '/updates'
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [notifyVersionDetected]);

  const candidateVersion =
    remoteUpdate?.version || buildUpdateVersion || (swNeedRefresh ? 'latest' : '');

  const updateAvailable =
    Boolean(candidateVersion) &&
    candidateVersion !== dismissedVersion &&
    (swNeedRefresh || Boolean(remoteUpdate) || Boolean(buildUpdateVersion));

  const applyUpdate = useCallback(async () => {
    setIsUpdating(true);
    const nextVersion = remoteUpdate?.version || buildUpdateVersion || CURRENT_APP_VERSION;
    if (nextVersion && nextVersion !== 'latest') {
      saveSeenVersion(nextVersion);
    }

    try {
      // Clear runtime caches so fresh HTML/version/features load immediately
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith('karar-live-data') || k.includes('workbox-runtime'))
            .map((k) => caches.delete(k))
        );
      }

      const reg = registrationRef.current || (await navigator.serviceWorker?.getRegistration?.());
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        // Give controllerchange 1200ms to fire reload, then force reload as fallback
        window.setTimeout(() => {
          if (!reloadingRef.current) {
            reloadingRef.current = true;
            window.location.reload();
          }
        }, 1200);
        return;
      }

      if (swNeedRefresh && updateSWRef.current) {
        await updateSWRef.current(true);
        return;
      }
    } catch {
      // Fallback to direct reload
    }

    if (!reloadingRef.current) {
      reloadingRef.current = true;
      window.location.reload();
    }
  }, [remoteUpdate, buildUpdateVersion, swNeedRefresh]);

  const dismissUpdate = useCallback(() => {
    if (candidateVersion) {
      saveDismissedVersion(candidateVersion);
      setDismissedVersion(candidateVersion);
    }
  }, [candidateVersion]);

  const markAllPushAlertsRead = useCallback(() => {
    setLivePushAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  return {
    currentVersion: activeInstalledVersion,
    updateAvailable,
    latestUpdate: remoteUpdate,
    candidateVersion,
    updatesHistory,
    livePushAlerts,
    isUpdating,
    applyUpdate,
    dismissUpdate,
    checkForUpdate,
    fetchUpdatesHistory,
    markAllPushAlertsRead,
  };
}
