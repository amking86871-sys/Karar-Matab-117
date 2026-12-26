import React, { useId } from 'react';
import type { OnlinePaymentMethodId } from './OnlinePaymentPage';
import jazzcashLogoImg from '../assets/images/jazzcash-logo.png';
import easypaisaLogoImg from '../assets/images/easypaisa-logo.png';

export const JAZZCASH_LOGO_URL = jazzcashLogoImg;
export const EASYPAISA_LOGO_URL = easypaisaLogoImg;

/** User-provided JazzCash logo image */
export function JazzCashLogo({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-lg bg-white border border-gray-200/80 p-0.5 flex items-center justify-center overflow-hidden shrink-0`}
    >
      <img
        src={JAZZCASH_LOGO_URL}
        alt="JazzCash"
        className="w-full h-full object-contain"
        loading="eager"
      />
    </div>
  );
}

/** User-provided Easypaisa logo image */
export function EasypaisaLogo({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-lg bg-white border border-gray-200/80 p-0.5 flex items-center justify-center overflow-hidden shrink-0`}
    >
      <img
        src={EASYPAISA_LOGO_URL}
        alt="Easypaisa"
        className="w-full h-full object-contain"
        loading="eager"
      />
    </div>
  );
}

/** Crisp Meezan Bank / IBFT brand emblem (royal plum & gold arch bank symbol) */
export function BankIBFTLogo({ className = 'w-10 h-10' }: { className?: string }) {
  const gradId = `ibftBg-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Meezan Bank IBFT logo"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6d2878" />
          <stop offset="100%" stopColor="#40174b" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="11" fill={`url(#${gradId})`} />
      {/* Gold bank dome / arch */}
      <path
        d="M22 10L34 17H10L22 10Z"
        fill="#facc15"
      />
      <rect x="13" y="19" width="3.5" height="10" rx="1" fill="#ffffff" />
      <rect x="20.25" y="19" width="3.5" height="10" rx="1" fill="#ffffff" />
      <rect x="27.5" y="19" width="3.5" height="10" rx="1" fill="#ffffff" />
      <rect x="10.5" y="30.5" width="23" height="3" rx="1.5" fill="#facc15" />
    </svg>
  );
}

/** Crisp Pay Card emblem (Visa Navy + Mastercard dual overlapping circles + Gold chip) */
export function PayCardLogo({ className = 'w-10 h-10' }: { className?: string }) {
  const gradId = `cardBg-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Debit and Credit Card logo"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="11" fill={`url(#${gradId})`} />
      {/* Mini card body */}
      <rect x="7" y="11" width="30" height="22" rx="4" fill="#1e293b" stroke="#60a5fa" strokeWidth="1.2" strokeOpacity="0.5" />
      {/* Gold chip */}
      <rect x="10.5" y="15.5" width="7" height="5.2" rx="1.2" fill="#facc15" />
      <line x1="14" y1="15.5" x2="14" y2="20.7" stroke="#854d0e" strokeWidth="0.8" />
      {/* Mastercard overlapping circles */}
      <circle cx="27.5" cy="26.5" r="3.6" fill="#eb001b" />
      <circle cx="31.5" cy="26.5" r="3.6" fill="#f79e1b" fillOpacity="0.92" />
      {/* Card number dots */}
      <circle cx="11.8" cy="27.5" r="1" fill="#e2e8f0" />
      <circle cx="15" cy="27.5" r="1" fill="#e2e8f0" />
      <circle cx="18.2" cy="27.5" r="1" fill="#e2e8f0" />
      <circle cx="21.4" cy="27.5" r="1" fill="#e2e8f0" />
    </svg>
  );
}

export function PaymentMethodLogo({
  method,
  className = 'w-10 h-10',
}: {
  method: OnlinePaymentMethodId;
  className?: string;
}) {
  if (method === 'jazzcash') return <JazzCashLogo className={className} />;
  if (method === 'easypaisa') return <EasypaisaLogo className={className} />;
  if (method === 'bank') return <BankIBFTLogo className={className} />;
  return <PayCardLogo className={className} />;
}

/** Compact right-side authentic brand mark strip for each payment row */
export function PaymentMethodBadgeStrip({ method }: { method: OnlinePaymentMethodId }) {
  if (method === 'jazzcash') {
    return (
      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg bg-white border border-gray-200 shadow-2xs h-7 min-w-[44px]">
        <img
          src={JAZZCASH_LOGO_URL}
          alt="JazzCash"
          className="h-5 w-auto max-w-[42px] object-contain"
          loading="eager"
          decoding="sync"
        />
      </span>
    );
  }
  if (method === 'easypaisa') {
    return (
      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg bg-white border border-gray-200 shadow-2xs h-7 min-w-[44px]">
        <img
          src={EASYPAISA_LOGO_URL}
          alt="Easypaisa"
          className="h-5 w-auto max-w-[48px] object-contain"
          loading="eager"
          decoding="sync"
        />
      </span>
    );
  }
  if (method === 'bank') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#faf5ff] border border-[#e9d5ff] text-[10px] font-black tracking-tight text-[#5b21b6]">
        <span className="w-2 h-2 rounded-sm bg-[#6d2878]" />
        <span>IBFT</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-gray-200 shadow-2xs">
      <span className="text-[10px] font-black italic text-[#1a1f71] tracking-tighter">VISA</span>
      <span className="inline-flex items-center -space-x-1.5" aria-hidden="true">
        <span className="w-3 h-3 rounded-full bg-[#eb001b] inline-block" />
        <span className="w-3 h-3 rounded-full bg-[#f79e1b]/95 inline-block" />
      </span>
      <span className="hidden sm:inline text-[9px] font-black text-[#007a33] tracking-tight">PayPak</span>
    </span>
  );
}
