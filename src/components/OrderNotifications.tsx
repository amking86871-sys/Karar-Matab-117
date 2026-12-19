import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BellRing,
  CheckCheck,
  PackageCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { formatStorePrice } from '../data/products';
import { EASE_PREMIUM } from './MotionPrimitives';

export interface OrderNotificationItem {
  id: string;
  orderId: string;
  type: 'created' | 'updated';
  customerName: string;
  city: string;
  total: number;
  paymentMethod: string;
  status: string;
  itemCount: number;
  createdAt: string;
  read: boolean;
}

export function playOrderNotificationChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.14, peak: 0.11 },
      { freq: 1318.5, start: 0.12, duration: 0.24, peak: 0.12 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.peak, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.duration + 0.02);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 550);
  } catch {
    // Web Audio API may be suspended before first user gesture
  }
}

export function triggerBrowserOrderNotification(item: OrderNotificationItem) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const title =
      item.type === 'created'
        ? `New Order #${item.orderId} — Karar Matab`
        : `Order #${item.orderId} Update — ${item.status}`;
    const body =
      item.type === 'created'
        ? `${item.customerName} (${item.city}) • PKR ${item.total.toLocaleString()} • ${item.paymentMethod}`
        : `Status changed to ${item.status} for ${item.customerName}`;

    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `km-order-${item.orderId}-${item.type}-${item.status}`,
    });
  } catch {
    // Fallback gracefully if Notification constructor fails inside restricted frames
  }
}

export const OrderLiveAlertBanner: React.FC<{
  alert: OrderNotificationItem | null;
  currency: 'PKR' | 'USD' | 'AED';
  onDismiss: () => void;
  onTrackOrder: (orderId: string) => void;
  onOpenAdminOrders?: () => void;
}> = ({ alert, currency, onDismiss, onTrackOrder, onOpenAdminOrders }) => {
  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          key={alert.id}
          initial={{ opacity: 0, x: 42, y: -8, scale: 0.94 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: 36, scale: 0.94 }}
          transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          role="status"
          aria-live="polite"
          className="fixed top-16 right-3 sm:right-5 z-[95] w-[calc(100vw-1.5rem)] max-w-[348px] rounded-2xl bg-[#054223] text-white border border-[#facc15]/70 shadow-[0_18px_46px_rgba(5,66,35,0.45)] overflow-hidden"
        >
          <div className="p-3.5 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#facc15] text-[#054223] flex items-center justify-center shrink-0 shadow-xs">
              {alert.type === 'created' ? (
                <ShoppingBag className="w-5 h-5" />
              ) : (
                <PackageCheck className="w-5 h-5" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#facc15]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>
                    {alert.type === 'created' ? 'New Live Order' : 'Order Status Update'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Dismiss order alert"
                  className="text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="font-display font-extrabold text-[13.5px] text-white mt-0.5 truncate">
                Order #{alert.orderId} · {formatStorePrice(alert.total, currency)}
              </p>
              <p className="text-[11px] text-emerald-100/90 truncate">
                {alert.customerName} • {alert.city} • {alert.paymentMethod}
              </p>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDismiss();
                    onTrackOrder(alert.orderId);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Truck className="w-3 h-3 text-[#facc15]" />
                  <span>Track</span>
                </button>
                {onOpenAdminOrders && (
                  <button
                    type="button"
                    onClick={() => {
                      onDismiss();
                      onOpenAdminOrders();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#facc15] hover:bg-[#eab308] text-[#054223] text-[11px] font-extrabold cursor-pointer transition-colors"
                  >
                    View in Admin
                  </button>
                )}
              </div>
            </div>
          </div>

          <motion.div
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: 8, ease: 'linear' }}
            style={{ transformOrigin: 'left' }}
            className="h-1 bg-[#facc15]"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export interface DropdownUpdateItem {
  id: string;
  version: string;
  title: string;
  description: string;
  targetUrl: string;
  publishedAt: string;
}

export const OrderNotificationDropdown: React.FC<{
  isOpen: boolean;
  notifications: OrderNotificationItem[];
  appUpdates?: DropdownUpdateItem[];
  unreadUpdatesCount?: number;
  isPushSubscribed?: boolean;
  onTogglePushSubscribe?: () => void;
  onOpenUpdatesPage?: (targetUrl?: string) => void;
  onMarkUpdatesRead?: () => void;
  currency: 'PKR' | 'USD' | 'AED';
  browserPerm: NotificationPermission | 'unsupported';
  onRequestBrowserPerm: () => void;
  onMarkAllRead: () => void;
  onSelectOrder: (orderId: string) => void;
  onOpenAdminOrders: () => void;
  onClose: () => void;
}> = ({
  isOpen,
  notifications,
  appUpdates = [],
  unreadUpdatesCount = 0,
  isPushSubscribed = false,
  onTogglePushSubscribe,
  onOpenUpdatesPage,
  onMarkUpdatesRead,
  currency,
  browserPerm,
  onRequestBrowserPerm,
  onMarkAllRead,
  onSelectOrder,
  onOpenAdminOrders,
  onClose,
}) => {
  const [dropdownTab, setDropdownTab] = React.useState<'orders' | 'updates'>('orders');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.96 }}
          transition={{ duration: 0.22, ease: EASE_PREMIUM }}
          className="absolute right-0 top-full mt-2 w-[315px] sm:w-[350px] bg-white dark:bg-[#0e1b14] rounded-2xl border border-gray-200 dark:border-emerald-800 shadow-2xl overflow-hidden z-50 text-left"
        >
          <div className="px-3.5 py-2.5 bg-[#f4fbf1] dark:bg-[#13241b] border-b border-emerald-100 dark:border-emerald-900 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-[#074d1b] dark:text-[#facc15]" />
              <span className="text-xs font-extrabold text-gray-900 dark:text-white">
                Notifications &amp; Updates
              </span>
            </div>
            <div className="flex items-center gap-2">
              {dropdownTab === 'orders' && notifications.some((n) => !n.read) && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span>Mark read</span>
                </button>
              )}
              {dropdownTab === 'updates' && unreadUpdatesCount > 0 && onMarkUpdatesRead && (
                <button
                  type="button"
                  onClick={onMarkUpdatesRead}
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span>Clear badge</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Orders / App Updates Tab Switcher */}
          <div className="px-3 pt-2 pb-1.5 bg-[#f4fbf1]/60 dark:bg-[#0c1811] border-b border-emerald-100/80 dark:border-emerald-950 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setDropdownTab('orders')}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                dropdownTab === 'orders'
                  ? 'bg-[#054223] text-[#facc15]'
                  : 'text-gray-600 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950'
              }`}
            >
              Orders ({notifications.filter((n) => !n.read).length})
            </button>
            <button
              type="button"
              onClick={() => {
                setDropdownTab('updates');
                onMarkUpdatesRead?.();
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                dropdownTab === 'updates'
                  ? 'bg-[#054223] text-[#facc15]'
                  : 'text-gray-600 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950'
              }`}
            >
              <span>App Updates</span>
              {unreadUpdatesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] leading-none">
                  {unreadUpdatesCount}
                </span>
              )}
            </button>
          </div>

          {dropdownTab === 'orders' ? (
            <>
              {browserPerm === 'default' && (
                <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-900/60 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold text-amber-900 dark:text-amber-200">
                    Get instant desktop &amp; phone alerts for new orders
                  </span>
                  <button
                    type="button"
                    onClick={onRequestBrowserPerm}
                    className="px-2 py-1 rounded-md bg-[#074d1b] text-white text-[10px] font-bold shrink-0 cursor-pointer hover:bg-[#054223]"
                  >
                    Enable Alerts
                  </button>
                </div>
              )}

              <div className="max-h-[290px] overflow-y-auto divide-y divide-gray-100 dark:divide-emerald-950">
                {notifications.length === 0 ? (
                  <div className="px-4 py-7 text-center space-y-1.5">
                    <Bell className="w-7 h-7 text-emerald-700/40 dark:text-emerald-300/30 mx-auto" />
                    <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
                      Real-time alerts active
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-emerald-200/70">
                      New orders and live status updates will appear here instantly.
                    </p>
                  </div>
                ) : (
                  notifications.slice(0, 12).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectOrder(item.orderId);
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-start gap-2.5 text-left hover:bg-[#f7fbf5] dark:hover:bg-[#13241b] transition-colors cursor-pointer ${
                        !item.read ? 'bg-emerald-50/60 dark:bg-emerald-950/35' : ''
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          item.type === 'created'
                            ? 'bg-[#074d1b] text-[#facc15]'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {item.type === 'created' ? (
                          <ShoppingBag className="w-4 h-4" />
                        ) : (
                          <Truck className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11.5px] font-extrabold text-gray-900 dark:text-white truncate">
                            #{item.orderId} · {item.type === 'created' ? 'New Order' : item.status}
                          </span>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-gray-600 dark:text-emerald-200/80 truncate">
                          {item.customerName} ({item.city}) — {formatStorePrice(item.total, currency)}
                        </p>
                        <p className="text-[10px] text-gray-400 dark:text-emerald-400/60 mt-0.5">
                          {new Date(item.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {item.paymentMethod}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="px-3.5 py-2 bg-gray-50 dark:bg-[#09150f] border-t border-gray-100 dark:border-emerald-950 flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminOrders();
                  }}
                  className="font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  Open Admin Orders →
                </button>
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  ● Live Sync
                </span>
              </div>
            </>
          ) : (
            <>
              {onTogglePushSubscribe && (
                <div className="px-3.5 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/40 border-b border-emerald-100 dark:border-emerald-900 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold text-emerald-950 dark:text-emerald-100">
                    {isPushSubscribed
                      ? 'Push alerts are ON for this device'
                      : 'Get push alerts for new updates'}
                  </span>
                  <button
                    type="button"
                    onClick={onTogglePushSubscribe}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold shrink-0 cursor-pointer ${
                      isPushSubscribed
                        ? 'bg-white dark:bg-[#13241b] border border-emerald-300 text-emerald-800 dark:text-emerald-200'
                        : 'bg-[#054223] text-[#facc15] hover:bg-[#07582d]'
                    }`}
                  >
                    {isPushSubscribed ? 'Turn Off' : 'Enable Push'}
                  </button>
                </div>
              )}

              <div className="max-h-[290px] overflow-y-auto divide-y divide-gray-100 dark:divide-emerald-950">
                {appUpdates.length === 0 ? (
                  <div className="px-4 py-7 text-center space-y-1.5">
                    <Bell className="w-7 h-7 text-emerald-700/40 dark:text-emerald-300/30 mx-auto" />
                    <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
                      No updates yet
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-emerald-200/70">
                      Published app updates and announcements will appear here.
                    </p>
                  </div>
                ) : (
                  appUpdates.slice(0, 10).map((upd) => (
                    <button
                      key={upd.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenUpdatesPage?.(upd.targetUrl || '/updates');
                      }}
                      className="w-full px-3.5 py-2.5 flex items-start gap-2.5 text-left hover:bg-[#f7fbf5] dark:hover:bg-[#13241b] transition-colors cursor-pointer"
                    >
                      <div className="px-1.5 py-1 rounded-lg bg-[#054223] text-[#facc15] text-[9.5px] font-mono font-extrabold shrink-0 mt-0.5">
                        v{upd.version}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11.5px] font-extrabold text-gray-900 dark:text-white truncate">
                          {upd.title}
                        </p>
                        <p className="text-[11px] text-gray-600 dark:text-emerald-200/80 line-clamp-2">
                          {upd.description}
                        </p>
                        <p className="text-[10px] text-gray-400 dark:text-emerald-400/60 mt-0.5">
                          {new Date(upd.publishedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="px-3.5 py-2 bg-gray-50 dark:bg-[#09150f] border-t border-gray-100 dark:border-emerald-950 flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUpdatesPage?.('/updates');
                  }}
                  className="font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  View All Updates →
                </button>
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  ● PWA Ready
                </span>
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
