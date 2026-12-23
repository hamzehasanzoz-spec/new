import React, { useId } from 'react';

/**
 * Logo — هوية MEDDY BUDDY: سحابة طبية ودودة بسماعة وعلامة زائد.
 * للأحجام الصغيرة (أقل من 40px) نستخدم العلامة المختصرة كي تبقى الملامح مقروءة،
 * وللأحجام الأكبر نستخدم الماسكوت المفصّل من ملفات الهوية البصرية.
 */
function CompactMark({ size, uid }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F7FAFF" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="92" height="92" rx="25" fill="#FFFFFF" stroke="#E1EDFF" strokeWidth="3" />
      <path
        d="M23 67 C12 67 9 54 17 46 C21 41 27 40 33 41 C36 27 47 21 58 25 C68 28 72 36 73 43 C84 45 89 55 82 63 C79 67 74 67 68 67 Z"
        fill={`url(#${uid}-fill)`}
        stroke="#5BA4FF"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="39" cy="52" r="3.5" fill="#0F1F3D" />
      <circle cx="60" cy="52" r="3.5" fill="#0F1F3D" />
      <path d="M45 60 Q50 66 55 60" fill="none" stroke="#0F1F3D" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M79 13 V33 M69 23 H89" stroke="#5BA4FF" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function MascotMark({ size, uid }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="35 50 480 435"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}-cloud`} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F7FAFF" />
        </linearGradient>
        <linearGradient id={`${uid}-stroke`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#78B5FF" />
          <stop offset="1" stopColor="#438EF2" />
        </linearGradient>
      </defs>
      <g id="cloud-mascot">
        <path
          d="M 160,410 C 92,410 48,369 48,309 C 48,254 87,214 145,207 C 153,139 204,96 270,96 C 335,96 383,137 394,202 C 454,207 495,249 495,309 C 495,369 450,410 382,410 Z"
          fill={`url(#${uid}-cloud)`}
          stroke={`url(#${uid}-stroke)`}
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="205" cy="286" rx="17" ry="22" fill="#0F1F3D" />
        <ellipse cx="339" cy="286" rx="17" ry="22" fill="#0F1F3D" />
        <circle cx="210" cy="279" r="5.5" fill="#FFFFFF" />
        <circle cx="344" cy="279" r="5.5" fill="#FFFFFF" />
        <ellipse cx="150" cy="326" rx="21" ry="12" fill="#FFC0D6" />
        <ellipse cx="394" cy="326" rx="21" ry="12" fill="#FFC0D6" />
        <path d="M 246,324 C 264,346 286,346 304,324" fill="none" stroke="#0F1F3D" strokeWidth="10" strokeLinecap="round" />
        <path
          d="M 105,330 C 94,383 119,437 176,440 L 270,440 C 327,440 354,401 343,330"
          fill="none"
          stroke="#173F78"
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="105" cy="330" r="12" fill="#173F78" />
        <circle cx="343" cy="330" r="12" fill="#173F78" />
        <circle cx="270" cy="440" r="27" fill="#5BA4FF" stroke="#173F78" strokeWidth="8" />
        <circle cx="270" cy="440" r="11" fill="#EAF3FF" stroke="#FFFFFF" strokeWidth="4" />
      </g>
      <g id="medical-plus">
        <rect x="440" y="65" width="64" height="64" rx="13" fill="#5BA4FF" stroke="#438EF2" strokeWidth="3" />
        <path d="M472 79 V115 M454 97 H490" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function Logo({ size = 40, showText = true, textColor = 'var(--content-default)' }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const Mark = size >= 40 ? MascotMark : CompactMark;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: Math.max(6, Math.round(size * 0.22)) }}>
      <Mark size={size} uid={uid} />

      {showText && (
        <div
          dir="ltr"
          style={{
            fontSize: Math.max(12, size * 0.4),
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ color: textColor }}>meddy</span>{' '}
          <span style={{ color: 'var(--brand-ink)' }}>buddy</span>
        </div>
      )}
    </div>
  );
}
