import React from 'react';

export function CategoryIcon({
  type,
  className = 'w-11 h-11 text-[#234d36]',
}: {
  type?: string;
  className?: string;
}) {
  switch (type) {
    case 'gut':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* Esophagus right wall curving into main C-shaped stomach and horizontal duodenum exit */}
          <path d="M23.6 9.5v4.8c0 1.4 1.1 2 2.4 1.2 2.8-1.6 6.2-.4 8.2 2.2 2.2 2.8 2.6 7.5.6 11.4-2.1 4-6.3 6.2-10.8 5.6-3.2-.4-5.4-2.2-6.8-4-.9-1.1-2.5-.8-2.5.8v7.5" />
          {/* Esophagus left wall down into lesser curvature and upper duodenum */}
          <path d="M20.2 9.5v5.5c0 3.2 2.6 5.2 3.8 7.5 1.1 2 .5 4.8-1.6 5.8-1.8.8-3.8-.1-5.4-1.2-2.6-1.7-5.6-.4-5.6 3.1V39" />
          {/* Inner wavy bubble line and two small dots */}
          <path d="M24.2 26.8c1-1.2 2.1.6 3.1-.5 1-1.1 2.2.4 3.3-.6" strokeWidth="1.4" />
          <circle cx="29.8" cy="24.5" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="25.2" cy="31.2" r="1" fill="currentColor" stroke="none" />
          <circle cx="29.4" cy="29.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'joint':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {/* Outer right leg contour */}
          <path d="M26 9l6.5 6.8c2.2 2.4 3 5.2 3 9.2v14" />
          {/* Outer left leg contour + vertical outer edge */}
          <path d="M12.5 19.5l5 5.2c1.2 1.3 1.5 2.8 1.5 5v9.3" />
          <path d="M15.2 28.5V39" />
          {/* Femur shaft ending in rounded condyle ball */}
          <path d="M17.2 14.5l5.4 5.6c-1.1 1.4-.9 3.4.5 4.7 1.5 1.4 3.8 1.3 5.1-.2 1.3-1.4 1.2-3.7-.2-5-1.1-1.1-2.8-1.2-4-.3l-4.2-4.4" />
          <path d="M21 11.2l4.8 5" />
          {/* Inner kneecap curve */}
          <path d="M29.6 17.5c2 2.2 2.8 5.2 2.8 9.2V39" strokeWidth="1.35" />
          {/* Tibia lower joint arch & shaft */}
          <path d="M21.8 39v-8.2c0-2 1.6-3.4 3.6-3.4s3.6 1.4 3.6 3.4V39" />
          <path d="M24.6 39v-7.5" strokeWidth="1.3" />
          <path d="M30.8 29.5V39" strokeWidth="1.3" />
          <circle cx="30.6" cy="24.2" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'vitality':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          {/* Seamless hollow double-outlined Mars symbol */}
          <path d="M25.6 19.6a9.6 9.6 0 1 0 2.8 2.8l5.8-5.8v4.6h3.2V11H27.2v3.2h4.6l-6.2 5.4z" />
          <circle cx="20.2" cy="27.8" r="6.1" />
        </svg>
      );
    case 'immunity':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Double-outlined shield */}
          <path d="M23 8.5l11.5 4.2v9.8c0 8.2-4.8 13.5-11.5 16.5-6.7-3-11.5-8.3-11.5-16.5v-9.8L23 8.5z" />
          <path d="M23 11.7l8.5 3.1v7.6c0 6.3-3.5 10.5-8.5 13-5-2.5-8.5-6.7-8.5-13v-7.6L23 11.7z" strokeWidth="1.35" />
          {/* Lightning bolt */}
          <path d="M24.2 16.2l-3.8 6.4h3.2l-1.2 5.4 4.4-6.8h-3.2l.6-5z" strokeWidth="1.6" />
          {/* Droplet badge */}
          <circle cx="33" cy="31.5" r="5.8" fill="var(--cat-badge-bg, #dde7df)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M33 28.4c-1.5 1.8-2.1 3-2.1 3.9a2.1 2.1 0 0 0 4.2 0c0-.9-.6-2.1-2.1-3.9z" strokeWidth="1.5" />
        </svg>
      );
    case 'oil':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          {/* Dropper bulb + collar + bottle + label + drop */}
          <path d="M19.5 13.5V10a2.5 2.5 0 0 1 5 0v3.5" />
          <rect x="17" y="13.5" width="10" height="3.2" rx="1" />
          <path d="M18.5 16.7h7l2.5 3.2V37a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V19.9l2.5-3.2z" />
          <path d="M16 23.5h12M16 33.5h12" strokeWidth="1.5" />
          {/* Small herbal cross/leaf emblem */}
          <path d="M22 26.5v4M20 28.5h4" strokeWidth="1.5" />
          {/* Droplet */}
          <path d="M33.5 28.5c-2.2 2.8-2.9 4.6-2.9 6a2.9 2.9 0 0 0 5.8 0c0-1.4-.7-3.2-2.9-6z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M35 13c-11 0-19 6.5-19 18 0 1.2.1 2.4.4 3.5C27 34.5 35 26 35 13z" />
          <path d="M13 36c3.5-5 9.5-11 17-16" />
          <path d="M20 24c1.2-3 4-5.5 7.5-7" strokeWidth="1.4" />
        </svg>
      );
  }
}

export function ScallopedDiscountBadge({
  topText,
  mainText,
  bottomText,
}: {
  topText: string;
  mainText: string;
  bottomText: string;
}) {
  // 20-point starburst seal matching the yellow badge in the hero
  const points: string[] = [];
  const spikes = 22;
  const outerR = 48;
  const innerR = 42;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes;
    const x = 50 + r * Math.cos(angle);
    const y = 50 + r * Math.sin(angle);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <div className="relative w-[92px] h-[92px] sm:w-[104px] sm:h-[104px] shrink-0 flex items-center justify-center select-none drop-shadow-md">
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full animate-[spin_8s_linear_infinite]">
        <polygon points={points.join(' ')} fill="#facc15" stroke="#eab308" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="37" fill="none" stroke="#854d0e" strokeWidth="0.9" strokeDasharray="3 2.5" opacity="0.55" />
      </svg>
      <div className="relative z-10 flex flex-col items-center justify-center leading-none text-[#142611] font-extrabold text-center">
        <span className="text-[11px] sm:text-xs tracking-wider uppercase">{topText}</span>
        <span className="text-2xl sm:text-[28px] tracking-tight my-0.5 tabular-nums">{mainText}</span>
        <span className="text-[11px] sm:text-xs tracking-wider uppercase">{bottomText}</span>
      </div>
    </div>
  );
}
