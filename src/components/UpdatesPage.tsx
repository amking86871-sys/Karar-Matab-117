import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppUpdateRecord, sanitizeTargetUrl } from '../version';
import {
  getActivePushSubscription,
  getPushSupportState,
  subscribeUserToPush,
  unsubscribeUserFromPush,
} from '../lib/pushClient';
import { AmbientBotanicalBackdrop, EASE_PREMIUM, MaskedTextReveal } from './MotionPrimitives';
import { PWAInstallButton } from './PWAInstallButton';

interface UpdatesPageProps {
  currentVersion: string;
  updates: AppUpdateRecord[];
  updateAvailable: boolean;
  isUpdating: boolean;
  userEmail?: string;
  userId?: string;
  onCheckForUpdate: () => Promise<boolean>;
  onApplyUpdate: () => void;
  onNavigateUrl: (url: string) => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
}

export const UpdatesPage: React.FC<UpdatesPageProps> = ({
  currentVersion,
  updates,
  updateAvailable,
  isUpdating,
  userEmail,
  userId,
  onCheckForUpdate,
  onApplyUpdate,
  onNavigateUrl,
  onBackHome,
  onNotify,
}) => {
  const [checking, setChecking] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [pushSupport, setPushSupport] = useState<'supported' | 'unsupported' | 'ios-needs-install'>('supported');

  useEffect(() => {
    setPushSupport(getPushSupportState());
    void getActivePushSubscription().then((sub) => {
      setIsSubscribed(Boolean(sub));
    });
  }, []);

  const handleCheckClick = async () => {
    setChecking(true);
    const found = await onCheckForUpdate();
    setChecking(false);
    if (found) {
      onNotify('New update available! Tap "Update Now" to install the latest version.');
    } else {
      onNotify(`You are on the latest version (v${currentVersion}).`);
    }
  };

  const handleTogglePush = async () => {
    setPushError(null);
    setPushLoading(true);
    try {
      if (isSubscribed) {
        const res = await unsubscribeUserFromPush();
        if (res.ok) {
          setIsSubscribed(false);
          onNotify('Push notifications turned off for this device.');
        } else {
          setPushError(res.error || 'Could not disable notifications.');
        }
      } else {
        const res = await subscribeUserToPush({ userEmail, userId });
        if (res.ok) {
          setIsSubscribed(true);
          onNotify('Push notifications enabled! You will receive instant update alerts.');
        } else {
          setPushError(res.error || 'Could not enable push notifications.');
        }
      }
    } finally {
      setPushLoading(false);
    }
  };

  return (
    <main className="flex-1 bg-[#f2f8f3] dark:bg-[#0b1610] py-8 px-4 relative overflow-hidden">
      <AmbientBotanicalBackdrop variant="soft" />

      <div className="max-w-[920px] mx-auto relative z-10 space-y-6">
        {/* Back Button & Title */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 hover:bg-[#054223] hover:text-white text-[#054223] dark:text-emerald-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>

          <PWAInstallButton variant="header" />
        </div>

        {/* Hero Status Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_PREMIUM }}
          className="rounded-[26px] bg-gradient-to-br from-[#054223] via-[#07582d] to-[#032f18] text-white p-6 sm:p-8 shadow-xl relative overflow-hidden"
        >
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#facc15] text-[#054223] text-[10.5px] font-extrabold uppercase tracking-wider">
                <Rocket className="w-3.5 h-3.5" />
                <span>App Version v{currentVersion}</span>
              </span>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
                <MaskedTextReveal>Karar Matab Updates &amp; Releases</MaskedTextReveal>
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                Stay up to date with new herbal features, faster checkout improvements, and real-time push alerts directly on Android, Windows PC, and supported iOS devices.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              {updateAvailable && (
                <button
                  type="button"
                  onClick={onApplyUpdate}
                  disabled={isUpdating}
                  className="px-5 py-2.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#054223] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Update Now</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCheckClick}
                disabled={checking}
                className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-4 h-4 text-[#facc15] ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Checking...' : 'Check for Updates'}</span>
              </button>
            </div>
          </div>
        </motion.section>

        {/* Push Notifications Subscription Card */}
        <section className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isSubscribed
                  ? 'bg-emerald-100 dark:bg-emerald-900 text-[#054223] dark:text-[#facc15]'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
              }`}
            >
              {isSubscribed ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-extrabold text-sm sm:text-base text-[#054223] dark:text-white">
                  Instant Push Notifications
                </h2>
                {isSubscribed && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    Subscribed
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 dark:text-emerald-100/80 max-w-lg">
                Receive real browser and device alerts whenever Karar Matab launches new features, updates, or seasonal herbal releases.
              </p>
              {pushSupport === 'ios-needs-install' && (
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 pt-0.5">
                  iPhone/iPad tip: Tap Safari Share → Add to Home Screen first to enable push notifications.
                </p>
              )}
              {pushError && (
                <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 pt-0.5">
                  {pushError}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleTogglePush}
            disabled={pushLoading || pushSupport === 'unsupported'}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors disabled:opacity-60 ${
              isSubscribed
                ? 'border border-gray-200 dark:border-emerald-700 bg-gray-50 dark:bg-[#0e1b14] text-gray-700 dark:text-emerald-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                : 'bg-[#054223] hover:bg-[#07582d] text-[#facc15] shadow-sm'
            }`}
          >
            {pushLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isSubscribed ? (
              <BellOff className="w-4 h-4" />
            ) : (
              <BellRing className="w-4 h-4" />
            )}
            <span>
              {isSubscribed ? 'Disable Alerts' : 'Enable Push Alerts'}
            </span>
          </button>
        </section>

        {/* Release History Timeline */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-extrabold text-lg text-[#054223] dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#16a34a] dark:text-[#facc15]" />
              <span>Release History</span>
            </h2>
            <span className="text-xs font-bold text-gray-500 dark:text-emerald-300/75">
              {updates.length} {updates.length === 1 ? 'release' : 'releases'}
            </span>
          </div>

          {updates.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-dashed border-emerald-200 dark:border-emerald-800 p-10 text-center space-y-2">
              <Rocket className="w-8 h-8 mx-auto text-emerald-700/40 dark:text-emerald-300/40" />
              <p className="text-sm font-bold text-[#054223] dark:text-white">
                You are running Karar Matab v{currentVersion}
              </p>
              <p className="text-xs text-gray-500 dark:text-emerald-200/70">
                New release notes published by the admin will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {updates.map((item, index) => {
                const notes = (item.releaseNotes || '')
                  .split('\n')
                  .map((l) => l.replace(/^[-•*]\s*/, '').trim())
                  .filter(Boolean);
                const safeUrl = sanitizeTargetUrl(item.targetUrl, '/updates');
                const publishedDate = new Date(item.publishedAt || item.createdAt);

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.2), ease: EASE_PREMIUM }}
                    className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#054223] text-[#facc15] text-[11px] font-extrabold tracking-wide">
                            v{item.version}
                          </span>
                          {index === 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                              Latest
                            </span>
                          )}
                        </div>
                        <h3 className="font-display font-extrabold text-base sm:text-lg text-[#054223] dark:text-white">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 dark:text-emerald-300/75">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {Number.isNaN(publishedDate.getTime())
                            ? 'Recently published'
                            : publishedDate.toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-gray-600 dark:text-emerald-100/85 leading-relaxed">
                      {item.description}
                    </p>

                    {notes.length > 0 && (
                      <ul className="rounded-xl bg-[#f4fbf3] dark:bg-[#0e1b14] border border-emerald-100 dark:border-emerald-900/80 p-3.5 space-y-1.5 text-xs text-gray-700 dark:text-emerald-100/90">
                        {notes.map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0 mt-0.5" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-gray-500 dark:text-emerald-300/65">
                        Published by {item.publishedBy || 'Karar Matab Team'}
                      </span>
                      {safeUrl !== '/updates' && (
                        <button
                          type="button"
                          onClick={() => onNavigateUrl(safeUrl)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e6f3ea] hover:bg-[#054223] hover:text-white text-[#054223] dark:bg-emerald-900/60 dark:text-[#facc15] dark:hover:bg-[#facc15] dark:hover:text-[#054223] text-xs font-bold transition-colors cursor-pointer"
                        >
                          <span>Open Page</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
