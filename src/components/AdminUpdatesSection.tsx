import React, { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
} from 'lucide-react';
import { AppUpdateRecord, CURRENT_APP_VERSION, bumpPatchVersion, compareVersions } from '../version';
import { adminFetch } from '../lib/adminFetch';

interface PushStatsResponse {
  totalActiveSubscribers: number;
  vapidConfigured: boolean;
  vapidMode: 'env' | 'generated-server-fallback';
  supabaseAdminSync: boolean;
  subscribers: Array<{
    id: string;
    deviceLabel: string;
    endpointHost: string;
    userEmail: string;
    isActive: boolean;
    createdAt: string;
    lastNotifiedAt?: string | null;
  }>;
}

interface AdminUpdatesSectionProps {
  authToken: string | null;
  onNotify: (msg: string) => void;
  onOpenPublicUpdates?: () => void;
}

const TARGET_PRESETS = [
  { label: 'Updates Page', value: '/updates' },
  { label: 'Home Store', value: '/' },
  { label: 'Combo Deals', value: '/#page/deals' },
  { label: 'Custom Baskets', value: '/#page/baskets' },
  { label: 'Consult Hakim', value: '/#page/consult' },
  { label: 'Track Order', value: '/#page/track' },
];

export const AdminUpdatesSection: React.FC<AdminUpdatesSectionProps> = ({
  authToken,
  onNotify,
  onOpenPublicUpdates,
}) => {
  const [updates, setUpdates] = useState<AppUpdateRecord[]>([]);
  const [stats, setStats] = useState<PushStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deliverySummary, setDeliverySummary] = useState<{
    version: string;
    sent: number;
    failed: number;
    removed: number;
    total: number;
  } | null>(null);

  const [title, setTitle] = useState('');
  const [liveVersion, setLiveVersion] = useState(CURRENT_APP_VERSION);
  const [version, setVersion] = useState(() => bumpPatchVersion(CURRENT_APP_VERSION));
  const [description, setDescription] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [targetUrl, setTargetUrl] = useState('/updates');

  const buildAuthHeaders = useCallback((): HeadersInit => {
    return {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    };
  }, [authToken]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [updRes, statsRes, verRes] = await Promise.all([
        adminFetch(
          '/api/admin/updates',
          {
            headers: buildAuthHeaders(),
            cache: 'no-store',
          },
          authToken
        ),
        adminFetch(
          '/api/admin/push/stats',
          {
            headers: buildAuthHeaders(),
            cache: 'no-store',
          },
          authToken
        ),
        fetch('/api/version', { cache: 'no-store' }),
      ]);

      let bestLive = CURRENT_APP_VERSION;
      if (verRes.ok) {
        const vData = (await verRes.json()) as { version?: string; nextVersion?: string };
        if (vData.version && compareVersions(vData.version, bestLive) > 0) {
          bestLive = vData.version;
        }
      }

      if (updRes.ok) {
        const data = (await updRes.json()) as { updates?: AppUpdateRecord[] };
        const list = Array.isArray(data.updates) ? data.updates : [];
        setUpdates(list);
        for (const u of list) {
          if (u.version && compareVersions(u.version, bestLive) > 0) {
            bestLive = u.version;
          }
        }
      } else {
        const body = (await updRes.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(body.error || 'Could not load updates history. Please sign in as admin.');
      }

      setLiveVersion(bestLive);
      setVersion(bumpPatchVersion(bestLive));

      if (statsRes.ok) {
        const data = (await statsRes.json()) as PushStatsResponse;
        setStats(data);
      }
    } catch {
      setErrorMsg('Network error loading updates and push statistics.');
    } finally {
      setLoading(false);
    }
  }, [buildAuthHeaders, authToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setDeliverySummary(null);

    if (!title.trim() || !description.trim()) {
      setErrorMsg('Please fill in Title and Description. Version updates automatically.');
      return;
    }

    setPublishing(true);
    try {
      const res = await adminFetch(
        '/api/admin/updates',
        {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify({
            title: title.trim(),
            version: version.trim(),
            autoBump: true,
            description: description.trim(),
            releaseNotes: releaseNotes.trim(),
            targetUrl: targetUrl.trim() || '/updates',
          }),
        },
        authToken
      );

      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        update?: AppUpdateRecord;
        currentVersion?: string;
        nextVersion?: string;
        pushDelivery?: {
          sent: number;
          failed: number;
          removed: number;
          total: number;
        };
      };

      if (!res.ok) {
        setErrorMsg(body.error || 'Failed to publish update.');
        return;
      }

      const publishedVersion = body.currentVersion || body.update?.version || version.trim();
      const nextAutoVersion = body.nextVersion || bumpPatchVersion(publishedVersion);

      if (body.update) {
        setUpdates((prev) => [body.update!, ...prev]);
      }
      if (body.pushDelivery) {
        setDeliverySummary({
          version: publishedVersion,
          ...body.pushDelivery,
        });
      }

      setLiveVersion(publishedVersion);
      setVersion(nextAutoVersion);

      onNotify(
        `Update v${publishedVersion} published! Next auto version: v${nextAutoVersion}. Push sent to ${body.pushDelivery?.sent ?? 0} device(s).`
      );

      setTitle('');
      setDescription('');
      setReleaseNotes('');
      void loadData();
    } catch {
      setErrorMsg('Failed to reach server while publishing update.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async (id: string, ver: string) => {
    setErrorMsg(null);
    try {
      const res = await adminFetch(
        `/api/admin/updates/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: buildAuthHeaders(),
        },
        authToken
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(body.error || 'Could not delete update.');
        return;
      }
      setUpdates((prev) => prev.filter((u) => u.id !== id));
      onNotify(`Deleted update v${ver}.`);
    } catch {
      setErrorMsg('Network error deleting update.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-xl text-[#054223] dark:text-white flex items-center gap-2">
            <BellRing className="w-5 h-5 text-[#16a34a] dark:text-[#facc15]" />
            <span>App Updates &amp; Notifications</span>
          </h2>
          <p className="text-xs text-gray-600 dark:text-emerald-200/80 mt-0.5">
            Publish new Karar Matab versions, trigger the Update Now popup on installed PWAs, and send real Web Push alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenPublicUpdates && (
            <button
              type="button"
              onClick={onOpenPublicUpdates}
              className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-[#13241b] text-[#054223] dark:text-[#facc15] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-emerald-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View /updates</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 rounded-lg bg-[#054223] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#07582d]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-emerald-300/70">
            Published Updates
          </p>
          <p className="font-display font-extrabold text-2xl text-[#054223] dark:text-white mt-1 tabular-nums">
            {updates.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-emerald-300/70">
            Active Subscribers
          </p>
          <p className="font-display font-extrabold text-2xl text-[#054223] dark:text-[#facc15] mt-1 tabular-nums flex items-center gap-2">
            <Users className="w-5 h-5 text-[#16a34a]" />
            <span>{stats?.totalActiveSubscribers ?? 0}</span>
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-emerald-300/70">
            Latest Live Version
          </p>
          <p className="font-display font-extrabold text-2xl text-[#054223] dark:text-white mt-1 tabular-nums">
            v{liveVersion}
          </p>
          <p className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5 tabular-nums">
            Next Auto: v{bumpPatchVersion(liveVersion)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900 p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-emerald-300/70">
            Web Push Engine
          </p>
          <p className="text-xs font-extrabold mt-2 inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {stats?.vapidMode === 'env' ? 'VAPID Env Ready' : 'VAPID Active (Server)'}
            </span>
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-xs font-semibold text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {deliverySummary && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Update <strong>v{deliverySummary.version}</strong> published! Delivered to{' '}
            <strong>{deliverySummary.sent}</strong> of {deliverySummary.total} subscribed device(s)
            {deliverySummary.failed > 0 ? ` · ${deliverySummary.failed} failed` : ''}
            {deliverySummary.removed > 0 ? ` · ${deliverySummary.removed} expired removed` : ''}.
          </span>
        </div>
      )}

      {/* Create & Publish Update Form */}
      <form
        onSubmit={handlePublish}
        className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-gray-100 dark:border-emerald-900 pb-3">
          <Rocket className="w-4 h-4 text-[#054223] dark:text-[#facc15]" />
          <h3 className="font-display font-extrabold text-sm sm:text-base text-[#054223] dark:text-white">
            Create &amp; Publish New Update
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1.5fr_0.7fr] gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-emerald-300 mb-1">
              Update Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Faster Checkout & All Pakistani Banks Added"
              className="w-full rounded-xl bg-[#f7fbf7] dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm font-medium text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-emerald-300 mb-1">
              Version Number *
            </label>
            <input
              type="text"
              required
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="e.g. 1.2.0"
              className="w-full rounded-xl bg-[#f7fbf7] dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-emerald-300 mb-1">
            Short Description (Shown in Popup &amp; Push Notification) *
          </label>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what users will get in this update..."
            className="w-full rounded-xl bg-[#f7fbf7] dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-emerald-300 mb-1">
            Release Notes (One feature per line)
          </label>
          <textarea
            rows={4}
            value={releaseNotes}
            onChange={(e) => setReleaseNotes(e.target.value)}
            placeholder={'- Added 43 Pakistani banks for IBFT transfer\n- 3D card animation checkout flow\n- Improved speed and mobile stability'}
            className="w-full rounded-xl bg-[#f7fbf7] dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-emerald-300">
            Target Page URL (When user clicks notification)
          </label>
          <input
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="/updates"
            className="w-full rounded-xl bg-[#f7fbf7] dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
          />
          <div className="flex flex-wrap gap-1.5">
            {TARGET_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setTargetUrl(preset.value)}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition-colors ${
                  targetUrl === preset.value
                    ? 'bg-[#054223] text-[#facc15] border-[#054223]'
                    : 'bg-gray-50 dark:bg-[#0e1b14] text-gray-600 dark:text-emerald-200 border-gray-200 dark:border-emerald-800 hover:bg-emerald-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#054223] hover:bg-[#07582d] text-[#facc15] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-70 transition-colors"
        >
          {publishing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Publishing &amp; Sending Push...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Publish Update &amp; Notify Users</span>
            </>
          )}
        </button>
      </form>

      {/* Update History Table */}
      <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 p-5 shadow-xs space-y-3">
        <h3 className="font-display font-extrabold text-sm sm:text-base text-[#054223] dark:text-white">
          Published Update History
        </h3>

        {updates.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-emerald-300/70 py-4">
            No updates published yet. Create your first release above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-emerald-900 text-[10.5px] uppercase tracking-wider text-gray-500 dark:text-emerald-300/75">
                  <th className="py-2 pr-3">Version</th>
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2 pr-3">Push Sent</th>
                  <th className="py-2 pr-3">Published</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-emerald-950">
                {updates.map((upd) => (
                  <tr key={upd.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[#054223] dark:text-[#facc15]">
                      v{upd.version}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-gray-900 dark:text-white max-w-[240px] truncate">
                      {upd.title}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-gray-500 dark:text-emerald-300/80">
                      {upd.targetUrl}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        {upd.pushSentCount}
                      </span>
                      {upd.pushFailedCount > 0 && (
                        <span className="text-red-500 ml-1">({upd.pushFailedCount} failed)</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-gray-500 dark:text-emerald-300/75 whitespace-nowrap">
                      {new Date(upd.publishedAt || upd.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(upd.id, upd.version)}
                        aria-label={`Delete version ${upd.version}`}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subscribed Devices Overview (masked endpoints, zero secret keys exposed) */}
      <div className="rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-extrabold text-sm sm:text-base text-[#054223] dark:text-white flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#16a34a]" />
            <span>Subscribed Devices ({stats?.totalActiveSubscribers ?? 0})</span>
          </h3>
        </div>

        {!stats || stats.subscribers.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-emerald-300/70 py-3">
            No push subscribers yet. Users can subscribe from the notification bell or the /updates page.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {stats.subscribers.map((sub) => (
              <div
                key={sub.id}
                className="rounded-xl bg-[#f7fbf7] dark:bg-[#0e1b14] border border-emerald-100 dark:border-emerald-900 p-3 text-xs space-y-1"
              >
                <p className="font-bold text-[#054223] dark:text-white truncate">
                  {sub.deviceLabel || 'Web Browser'}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-emerald-300/75 truncate">
                  {sub.userEmail || 'Guest subscriber'} · {sub.endpointHost}
                </p>
                <p className="text-[10px] text-gray-400">
                  Joined {new Date(sub.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
