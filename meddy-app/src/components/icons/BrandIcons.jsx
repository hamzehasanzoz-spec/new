import React from 'react';

/**
 * أيقونات الهوية البصرية الجديدة (Meddy Buddy icon set).
 * خطوط خارجية بلون النص الحالي مع لمسة السماء الزرقاء #5BA4FF،
 * فتعمل في الوضع الفاتح والليلي معاً.
 */
function BrandIcon({ size = 20, className = '', children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 260 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flexShrink: 0 }}
      {...rest}
    >
      {children}
    </svg>
  );
}

const SKY = '#5BA4FF';

export function ChatIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M35 45 Q35 25 60 25 H195 Q220 25 220 50 V145 Q220 170 195 170 H105 L55 205 V170 Q35 165 35 145 Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <circle cx="90" cy="100" r="10" fill={SKY} />
      <circle cx="130" cy="100" r="10" fill={SKY} />
      <circle cx="170" cy="100" r="10" fill={SKY} />
    </BrandIcon>
  );
}

export function CloudIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M23 67 C12 67 9 54 17 46 C21 41 27 40 33 41 C36 27 47 21 58 25 C68 28 72 36 73 43 C84 45 89 55 82 63 C79 67 74 67 68 67 Z"
        transform="translate(8 25) scale(2.35)"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </BrandIcon>
  );
}

export function FlaskIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M95 25 H155 M110 25 V105 L45 205 Q35 225 65 225 H185 Q215 225 205 205 L140 105 V25"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M75 170 H175" stroke={SKY} strokeWidth="18" strokeLinecap="round" />
    </BrandIcon>
  );
}

export function HeartbeatIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M125 220 C20 145 20 60 75 45 C110 35 125 65 125 65 C125 65 145 35 180 45 C235 60 230 145 125 220 Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <path
        d="M35 130 H85 L105 95 L130 165 L150 120 H205"
        fill="none"
        stroke={SKY}
        strokeWidth="14"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </BrandIcon>
  );
}

export function MedicalBookIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M35 45 Q90 20 125 55 V210 Q85 180 35 205 Z M125 55 Q165 20 215 45 V205 Q165 180 125 210 Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <path d="M125 85 V150 M92 117 H158" stroke={SKY} strokeWidth="16" strokeLinecap="round" />
    </BrandIcon>
  );
}

export function PillIcon(props) {
  return (
    <BrandIcon {...props}>
      <g transform="rotate(-42 125 125)">
        <rect
          x="65"
          y="35"
          width="120"
          height="180"
          rx="60"
          fill="currentColor"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeWidth="14"
        />
        <path d="M65 125 H185" stroke={SKY} strokeWidth="14" />
        <path d="M65 125 V95 Q65 35 125 35 H125" fill={SKY} opacity="0.8" />
      </g>
    </BrandIcon>
  );
}

export function ShieldPlusIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M125 25 L220 60 V130 Q220 205 125 245 Q30 205 30 130 V60 Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <path d="M125 78 V170 M79 124 H171" stroke={SKY} strokeWidth="18" strokeLinecap="round" />
    </BrandIcon>
  );
}

export function StethoscopeIcon(props) {
  return (
    <BrandIcon {...props}>
      <path
        d="M80 35 V95 C80 150 155 150 155 95 V35 M65 35 Q80 20 95 35 M140 35 Q155 20 170 35 M155 150 V175 Q155 215 195 215 Q235 215 235 175 V155"
        fill="none"
        stroke="currentColor"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="235" cy="145" r="18" fill={SKY} stroke="currentColor" strokeWidth="10" />
    </BrandIcon>
  );
}
