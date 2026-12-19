import { supabase } from './supabase';

export type PushSupportState = 'supported' | 'unsupported' | 'ios-needs-install';

export function getPushSupportState(): PushSupportState {
  if (typeof window === 'undefined') return 'unsupported';
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  if (isIOS && !isStandalone && !('PushManager' in window)) {
    return 'ios-needs-install';
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'unsupported';
  }
  return 'supported';
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Windows/i.test(ua)
    ? 'Windows PC'
    : /Mac OS X/i.test(ua)
    ? 'macOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'Device';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${os} · ${browser}`;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function fetchVapidPublicKey(): Promise<string> {
  const res = await fetch('/api/push/public-key', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Could not load push notification key from server.');
  }
  const data = (await res.json()) as { publicKey?: string };
  if (!data.publicKey) {
    throw new Error('Push notification key is not configured on the server yet.');
  }
  return data.publicKey;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return null;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export interface SubscribePushResult {
  ok: boolean;
  error?: string;
  subscription?: PushSubscription;
}

export async function subscribeUserToPush(options?: {
  userEmail?: string;
  userId?: string;
}): Promise<SubscribePushResult> {
  const support = getPushSupportState();
  if (support === 'ios-needs-install') {
    return {
      ok: false,
      error: 'On iPhone/iPad, tap Share → Add to Home Screen first, then enable notifications from the installed app.',
    };
  }
  if (support === 'unsupported') {
    return {
      ok: false,
      error: 'Push notifications are not supported on this browser.',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        error:
          permission === 'denied'
            ? 'Notifications are blocked in your browser settings. Please allow notifications for Karar Matab.'
            : 'Notification permission was dismissed.',
      };
    }

    const registration = await navigator.serviceWorker.ready;
    const publicKey = await fetchVapidPublicKey();

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
    }

    const json = subscription.toJSON();
    const endpoint = json.endpoint || subscription.endpoint;
    const p256dh = json.keys?.p256dh || '';
    const auth = json.keys?.auth || '';
    const deviceLabel = detectDeviceLabel();

    if (!endpoint || !p256dh || !auth) {
      return { ok: false, error: 'Browser returned an incomplete push subscription.' };
    }

    // 1. Register on our server API (saves to SQLite + Supabase if service key configured)
    const serverRes = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint,
        keys: { p256dh, auth },
        userEmail: options?.userEmail || '',
        userId: options?.userId || null,
        deviceLabel,
        userAgent: navigator.userAgent,
      }),
    });

    if (!serverRes.ok) {
      const errBody = (await serverRes.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        error: errBody.error || 'Could not save push subscription on the server.',
      };
    }

    // 2. Best-effort client-side Supabase insert as well (if table exists and RLS permits)
    if (supabase) {
      try {
        await supabase.from('push_subscriptions').insert({
          endpoint,
          p256dh,
          auth,
          user_email: options?.userEmail || '',
          device_label: deviceLabel,
          user_agent: navigator.userAgent,
          is_active: true,
        });
      } catch {
        // Ignore duplicate/RLS notice because server already persisted it
      }
    }

    return { ok: true, subscription };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to enable push notifications.',
    };
  }
}

export async function unsubscribeUserFromPush(): Promise<{ ok: boolean; error?: string }> {
  try {
    const subscription = await getActivePushSubscription();
    if (!subscription) {
      return { ok: true };
    }
    const endpoint = subscription.endpoint;
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint }),
    }).catch(() => {});

    await subscription.unsubscribe();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to unsubscribe from push notifications.',
    };
  }
}
