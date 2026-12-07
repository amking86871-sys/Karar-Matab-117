import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  QrCode,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'header' | 'footer' | 'footer-qr-card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'topbar',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isMobile, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://kararmatab.com';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(appOrigin, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#054223',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore QR generation failure
      });
    return () => {
      active = false;
    };
  }, [appOrigin]);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appOrigin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'karar-matab-app-qr.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      {variant === 'footer-qr-card' ? (
        <div className={`mt-3 pt-2.5 border-t border-white/10 ${className}`}>
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 transition-colors text-left cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center shadow-xs">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Scan QR code for Karar Matab App"
                  className="w-full h-full object-contain"
                />
              ) : (
                <QrCode className="w-7 h-7 text-[#054223]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold text-[#facc15] leading-tight group-hover:underline">
                Scan QR Code
              </p>
              <p className="text-[10px] text-green-100/85 leading-snug mt-0.5">
                Open &amp; install app on mobile
              </p>
            </div>
          </button>
        </div>
      ) : variant === 'footer' ? (
        <div className={`inline-flex flex-wrap items-center gap-3 ${className}`}>
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#facc15] hover:text-white hover:underline transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Install App (PC &amp; Mobile)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:text-[#facc15] transition-colors cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span>QR Code</span>
          </button>
        </div>
      ) : variant === 'header' ? (
        <div className={`inline-flex items-center gap-1.5 ${className}`}>
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#074d1b] hover:bg-[#053b14] text-[#facc15] font-bold text-xs shadow-xs cursor-pointer transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            title="Show QR Code"
            aria-label="Show QR Code"
            className="p-1.5 rounded-full bg-[#074d1b] hover:bg-[#053b14] text-[#facc15] cursor-pointer transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className={`inline-flex items-center gap-1 shrink-0 ${className}`}>
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              title="Install Karar Matab app on PC or Mobile"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#facc15] hover:bg-[#fde047] text-[#054223] font-extrabold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer shadow-2xs transition-colors"
            >
              <Download className="w-3 h-3 shrink-0 stroke-[2.5]" />
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            title="Scan QR Code on Mobile"
            aria-label="Scan QR Code"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[#facc15] font-bold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <QrCode className="w-3 h-3 shrink-0" />
            <span>QR</span>
          </button>
        </div>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md my-auto rounded-2xl bg-white dark:bg-[#0e1b14] border border-emerald-200 dark:border-emerald-800 shadow-2xl overflow-hidden text-left text-gray-900 dark:text-gray-100"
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
                    Karar Matab App &amp; QR Code
                  </h3>
                  <p className="text-[11px] text-emerald-100/85">
                    Install on PC, Android &amp; iPhone or scan QR
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install and QR modal"
                className="p-1.5 rounded-full hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              {/* Scannable QR Code Card */}
              <div className="p-4 rounded-2xl bg-[#f3fbf1] dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 flex flex-col items-center text-center space-y-2.5">
                <div className="bg-white p-2.5 rounded-2xl shadow-sm border border-emerald-100">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Karar Matab QR Code"
                      className="w-40 h-40 object-contain"
                    />
                  ) : (
                    <div className="w-40 h-40 flex items-center justify-center text-emerald-800">
                      <QrCode className="w-16 h-16" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-extrabold text-sm text-[#054223] dark:text-[#facc15]">
                    Scan with Mobile Camera
                  </p>
                  <p className="text-[11px] text-gray-600 dark:text-emerald-200/80 mt-0.5 break-all">
                    {appOrigin}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    disabled={!qrDataUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#054223] hover:bg-[#074d1b] text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-[#facc15]" />
                    <span>Download QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-[#0c1811] font-bold hover:bg-emerald-50 dark:hover:bg-emerald-900/40 cursor-pointer"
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

              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowGuideModal(false);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#facc15]" />
                  <span>Install App on This Device</span>
                </button>
              )}

              {isInIframe && !isInstalled && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-2">
                  <p className="font-bold">
                    Preview mode detected: Open the app in a direct browser tab for 1-click PC/Mobile install.
                  </p>
                  <a
                    href={appOrigin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#054223] text-white font-bold hover:bg-[#074d1b]"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#facc15]" />
                    <span>Open App in New Tab</span>
                  </a>
                </div>
              )}

              {!isInstalled && (
                isIOS ? (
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
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#102017] border border-gray-200 dark:border-emerald-900/70 space-y-2">
                    <div className="flex items-center gap-2 font-extrabold text-sm text-[#054223] dark:text-[#facc15]">
                      <Laptop className="w-4 h-4" />
                      <span>Install on PC / Laptop (Chrome or Edge)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-gray-700 dark:text-gray-200 leading-relaxed">
                      <li>
                        Click the <strong>Install App</strong> icon in the address bar, or open menu (<strong>⋮</strong> / <strong>⋯</strong>) → <strong>Install Karar Matab</strong>.
                      </li>
                      <li>
                        Or scan the QR code above with your phone camera to install on mobile.
                      </li>
                    </ol>
                  </div>
                )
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
