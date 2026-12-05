import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'header' | 'footer';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'topbar',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isMobile, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const appOrigin = typeof window !== 'undefined' ? window.location.origin : '/';

  return (
    <>
      {variant === 'footer' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#facc15] hover:text-white hover:underline transition-colors cursor-pointer ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install App (PC &amp; Mobile)</span>
        </button>
      ) : variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#074d1b] hover:bg-[#053b14] text-[#facc15] font-bold text-xs shadow-xs cursor-pointer transition-colors whitespace-nowrap ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="Install Karar Matab app on PC or Mobile"
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#facc15] hover:bg-[#fde047] text-[#054223] font-extrabold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer shadow-2xs transition-colors ${className}`}
        >
          <Download className="w-3 h-3 shrink-0 stroke-[2.5]" />
          <span>Install App</span>
        </button>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 shadow-2xl overflow-hidden text-left text-gray-900 dark:text-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#054223] px-5 py-4 flex items-center justify-between gap-3 text-white">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Karar Matab App Icon"
                  className="w-10 h-10 rounded-xl shadow-md shrink-0"
                />
                <div>
                  <h3 className="font-display font-extrabold text-sm sm:text-base text-white">
                    Install Karar Matab App
                  </h3>
                  <p className="text-[11px] text-emerald-100/85">
                    Works on Windows, Mac, Android &amp; iPhone
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="p-1.5 rounded-full hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowGuideModal(false);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#facc15]" />
                  <span>Install Now</span>
                </button>
              )}

              {isInIframe && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-2">
                  <p className="font-bold">
                    Preview mode detected: Open the app directly in Chrome, Edge, or Safari to enable 1-click installation.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={appOrigin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#054223] text-white font-bold hover:bg-[#074d1b]"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#facc15]" />
                      <span>Open in Browser Tab</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 font-bold hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {isIOS ? (
                <div className="p-3.5 rounded-xl bg-[#f3fbf1] dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-900 space-y-2">
                  <div className="flex items-center gap-2 font-extrabold text-sm text-[#054223] dark:text-[#facc15]">
                    <Smartphone className="w-4 h-4" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-gray-700 dark:text-gray-200 leading-relaxed">
                    <li>
                      Tap the{' '}
                      <span className="inline-flex items-center gap-1 font-bold text-[#054223] dark:text-[#facc15]">
                        <Share className="w-3.5 h-3.5" /> Share
                      </span>{' '}
                      button in Safari&apos;s toolbar.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> in the top-right corner to install the app.
                    </li>
                  </ol>
                </div>
              ) : isMobile ? (
                <div className="p-3.5 rounded-xl bg-[#f3fbf1] dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-900 space-y-2">
                  <div className="flex items-center gap-2 font-extrabold text-sm text-[#054223] dark:text-[#facc15]">
                    <Smartphone className="w-4 h-4" />
                    <span>Android Mobile (Chrome / Edge)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-gray-700 dark:text-gray-200 leading-relaxed">
                    <li>
                      Tap the <strong>⋮ Menu</strong> button at the top-right of Chrome.
                    </li>
                    <li>
                      Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </li>
                    <li>
                      Confirm <strong>Install</strong> — the Karar Matab app icon will appear on your home screen.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#f3fbf1] dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-900 space-y-2">
                    <div className="flex items-center gap-2 font-extrabold text-sm text-[#054223] dark:text-[#facc15]">
                      <Laptop className="w-4 h-4" />
                      <span>PC / Laptop (Chrome or Edge)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-gray-700 dark:text-gray-200 leading-relaxed">
                      <li>
                        Click the <strong>Install App</strong> icon on the right side of the browser address bar.
                      </li>
                      <li>
                        Or click the browser menu (<strong>⋮</strong> / <strong>⋯</strong>) → <strong>Apps / Save and share</strong> → <strong>Install Karar Matab</strong>.
                      </li>
                    </ol>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#102017] border border-gray-200 dark:border-emerald-900/70 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-gray-800 dark:text-emerald-200">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>On Mobile (Android / iPhone)</span>
                    </div>
                    <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
                      Open this link on your phone in Chrome (tap <strong>⋮ → Install app</strong>) or Safari on iPhone (tap <strong>Share → Add to Home Screen</strong>).
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-gray-800 dark:text-gray-100 font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
