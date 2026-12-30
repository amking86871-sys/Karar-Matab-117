import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import { ArrowUpRight, Check, Copy, QrCode, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { EASE_PREMIUM } from './MotionPrimitives';

export const MobileQRSection: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [activeGuide, setActiveGuide] = useState<'ios' | 'android' | null>(null);
  const [copied, setCopied] = useState(false);
  const { isInstallable, install } = usePWAInstall();

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://kararmatab.com';

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(appUrl, {
      width: 340,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore QR generation failure
      });
    return () => {
      mounted = false;
    };
  }, [appUrl]);

  const handleAndroidClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setActiveGuide((prev) => (prev === 'android' ? null : 'android'));
  };

  const handleIosClick = () => {
    setActiveGuide((prev) => (prev === 'ios' ? null : 'ios'));
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="mobile-qr-access"
      className="bg-white dark:bg-[#0e1b14] py-10 border-t border-gray-100 dark:border-emerald-950/60"
    >
      <div className="max-w-[980px] mx-auto px-4 text-center">
        <h2 className="font-display font-extrabold text-[19px] sm:text-[21px] text-gray-900 dark:text-white tracking-tight">
          Open Karar Matab on Any Phone
        </h2>
        <p className="text-[12px] sm:text-[13px] text-gray-500 dark:text-emerald-200/75 mt-1">
          Share or scan this QR code so anyone can open our official website instantly
        </p>

        <div className="mt-5 flex flex-col items-center justify-center min-h-[76px]">
          <AnimatePresence mode="wait" initial={false}>
            {!isOpen ? (
              <motion.div
                key="qr-pill-trigger"
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ duration: 0.24, ease: EASE_PREMIUM }}
                className="flex flex-col items-center gap-2.5"
              >
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setActiveGuide(null);
                    setIsOpen(true);
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#18191f] hover:bg-[#101116] dark:bg-[#054223] dark:hover:bg-[#074d1b] text-white font-bold text-[13px] shadow-[0_10px_24px_rgba(0,0,0,0.18)] border border-white/10 cursor-pointer transition-colors"
                >
                  <QrCode className="w-4 h-4 text-[#4ade80] shrink-0" />
                  <span>Open Website</span>
                  <span className="text-white/40 text-xs">•</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/85 shrink-0" />
                </motion.button>

                <p className="text-[10.5px] text-gray-400 dark:text-emerald-300/65 font-medium">
                  Bonus: Prompt instant PWA Install to Home Screen!
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="qr-expanded-card"
                initial={{ opacity: 0, scale: 0.9, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 8 }}
                transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                className="w-full max-w-[292px] bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-800 shadow-[0_16px_44px_rgba(0,0,0,0.12)] p-4 text-left"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-[#eef8eb] dark:bg-emerald-950 border border-emerald-200/80 dark:border-emerald-800 flex items-center justify-center p-1 shrink-0">
                      <img
                        src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png"
                        alt="Karar Matab"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="leading-tight min-w-0">
                      <p className="font-display font-extrabold text-[12px] text-gray-900 dark:text-white truncate">
                        Karar Matab
                      </p>
                      <p className="text-[9.5px] text-gray-500 dark:text-emerald-300/75 truncate">
                        Pure Unani Herbal Care
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close QR card"
                    className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-gray-500 dark:text-emerald-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Crisp White QR Canvas */}
                <div className="flex justify-center py-2">
                  <div className="bg-white p-2 rounded-xl border border-gray-100 shadow-2xs">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Scan QR code to open Karar Matab"
                        className="w-[176px] h-[176px] object-contain block"
                      />
                    ) : (
                      <div className="w-[176px] h-[176px] flex items-center justify-center text-gray-400">
                        <QrCode className="w-14 h-14" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Caption */}
                <div className="text-center mt-1.5 space-y-0.5">
                  <p className="font-bold text-[12px] text-gray-900 dark:text-white">
                    Scan with your phone
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-emerald-300/70">
                    Opens Karar Matab website directly
                  </p>
                </div>

                {/* iOS & Android Quick Action Buttons */}
                <div className="grid grid-cols-2 gap-2 mt-3.5">
                  <button
                    type="button"
                    onClick={handleIosClick}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-[11.5px] font-bold transition-colors cursor-pointer ${
                      activeGuide === 'ios'
                        ? 'border-[#074d1b] bg-[#eef8eb] text-[#054223] dark:border-[#facc15] dark:bg-emerald-900/60 dark:text-[#facc15]'
                        : 'border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0c1811] text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-emerald-950/60'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                    </svg>
                    <span>iOS</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAndroidClick}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-[11.5px] font-bold transition-colors cursor-pointer ${
                      activeGuide === 'android'
                        ? 'border-[#074d1b] bg-[#eef8eb] text-[#054223] dark:border-[#facc15] dark:bg-emerald-900/60 dark:text-[#facc15]'
                        : 'border-gray-200 dark:border-emerald-800 bg-white dark:bg-[#0c1811] text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-emerald-950/60'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M17.523 15.341a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5m-11.046 0a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5m11.405-6.02l1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152L17.136 8.95C15.61 8.25 13.863 7.85 12 7.85c-1.863 0-3.61.4-5.136 1.1L4.841 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.186.343 14.66 0 18.76h24c-.343-4.1-2.688-7.574-6.118-9.439" />
                    </svg>
                    <span>Android</span>
                  </button>
                </div>

                {/* Inline Platform Guide when iOS / Android tapped */}
                <AnimatePresence>
                  {activeGuide && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2.5 p-2.5 rounded-xl bg-[#f3fbf1] dark:bg-[#0c1811] border border-emerald-200/80 dark:border-emerald-900 text-[10.5px] text-gray-700 dark:text-emerald-100/90 space-y-1.5">
                        {activeGuide === 'ios' ? (
                          <p className="leading-relaxed">
                            <strong>iPhone / iPad:</strong> Scan QR in Camera → open in Safari → tap{' '}
                            <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                          </p>
                        ) : (
                          <p className="leading-relaxed">
                            <strong>Android:</strong> Scan QR in Camera → open in Chrome → tap{' '}
                            <strong>⋮ Menu</strong> → <strong>Install app</strong>.
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Website link copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy website link</span>
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
