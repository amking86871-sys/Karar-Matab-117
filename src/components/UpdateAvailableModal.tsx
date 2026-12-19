import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import { AppUpdateRecord } from '../version';
import { EASE_PREMIUM } from './MotionPrimitives';

interface UpdateAvailableModalProps {
  isOpen: boolean;
  latestUpdate: AppUpdateRecord | null;
  candidateVersion: string;
  currentVersion: string;
  isUpdating: boolean;
  onUpdateNow: () => void;
  onLater: () => void;
}

export const UpdateAvailableModal: React.FC<UpdateAvailableModalProps> = ({
  isOpen,
  latestUpdate,
  candidateVersion,
  currentVersion,
  isUpdating,
  onUpdateNow,
  onLater,
}) => {
  const versionBadge =
    latestUpdate?.version || (candidateVersion && candidateVersion !== 'latest' ? candidateVersion : '');

  const bulletNotes = (latestUpdate?.releaseNotes || '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="pwa-update-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="karar-update-modal-title"
          onClick={onLater}
        >
          <motion.div
            key="pwa-update-modal-card"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] bg-white dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 shadow-[0_28px_70px_rgba(5,66,35,0.42)] overflow-hidden text-left"
          >
            {/* Branded Emerald Header */}
            <div className="bg-gradient-to-br from-[#054223] via-[#07582d] to-[#043019] px-6 py-5 text-white relative">
              <button
                type="button"
                onClick={onLater}
                aria-label="Dismiss update popup"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/12 hover:bg-white/25 flex items-center justify-center text-white/85 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3.5 pr-8">
                <div className="w-12 h-12 rounded-2xl bg-[#facc15] text-[#054223] flex items-center justify-center shadow-lg shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2
                    id="karar-update-modal-title"
                    className="font-display font-extrabold text-lg sm:text-xl leading-tight text-white"
                  >
                    New Update Available! 🎉
                  </h2>
                  <p className="text-xs sm:text-[13px] text-emerald-100/90 mt-0.5">
                    A new version of Karar Matab is available.
                  </p>
                </div>
              </div>

              {versionBadge && (
                <div className="mt-3.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[11px] font-bold text-[#fef08a]">
                  <span>v{currentVersion}</span>
                  <ArrowRight className="w-3 h-3" />
                  <span>v{versionBadge}</span>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {latestUpdate ? (
                <div className="space-y-2.5">
                  <p className="font-display font-bold text-sm sm:text-base text-[#054223] dark:text-[#facc15]">
                    {latestUpdate.title}
                  </p>
                  {latestUpdate.description && (
                    <p className="text-xs sm:text-[13px] text-gray-600 dark:text-emerald-100/85 leading-relaxed">
                      {latestUpdate.description}
                    </p>
                  )}
                  {bulletNotes.length > 0 && (
                    <ul className="rounded-xl bg-[#f4fbf3] dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900 p-3 space-y-1.5 text-xs text-gray-700 dark:text-emerald-100/90">
                      {bulletNotes.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#16a34a] shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-gray-600 dark:text-emerald-100/85 leading-relaxed">
                  Install the latest improvements, faster speed, and newly added features right away without reinstalling the app.
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onUpdateNow}
                  disabled={isUpdating}
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-[#054223] hover:bg-[#07582d] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer disabled:opacity-75"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#facc15]" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 text-[#facc15]" />
                      <span>Update Now</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onLater}
                  disabled={isUpdating}
                  className="w-full sm:w-auto py-3 px-5 rounded-xl border border-gray-200 dark:border-emerald-800 bg-gray-50 dark:bg-[#13241b] hover:bg-gray-100 dark:hover:bg-emerald-950 text-gray-700 dark:text-emerald-100 font-bold text-sm transition-colors cursor-pointer"
                >
                  Later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
