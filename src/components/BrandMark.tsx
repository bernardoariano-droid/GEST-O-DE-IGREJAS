import React from 'react';

export const BrandLogoMark: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Cross */}
    <path
      d="M24 6V24M18.5 12H29.5"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Open Bible / Book pages */}
    <path
      d="M8 24.5C12.5 22.8 18.2 23.6 24 27.2C29.8 23.6 35.5 22.8 40 24.5V37.5C35.2 35.5 29.6 36.2 24 39.5C18.4 36.2 12.8 35.5 8 37.5V24.5Z"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path
      d="M24 27.2V39.5"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Subtle bottom rays */}
    <path
      d="M13 31.2C16.2 30.5 19.3 31 21.8 32.3M35 31.2C31.8 30.5 28.7 31 26.2 32.3"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.75"
    />
  </svg>
);

export const ChurchSilhouette: React.FC<{ className?: string }> = ({
  className = 'w-full h-24',
}) => (
  <svg
    viewBox="0 0 280 110"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Rolling hills */}
    <path
      d="M0 95C45 80 95 88 140 94C190 100 235 84 280 92V110H0V95Z"
      stroke="currentColor"
      strokeWidth="1.2"
      opacity="0.35"
    />
    <path
      d="M0 104C65 95 125 102 185 98C225 95 255 98 280 102"
      stroke="currentColor"
      strokeWidth="1"
      opacity="0.25"
    />
    {/* Church building wireframe */}
    <path
      d="M118 89V56L140 42L162 56V89"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Steeple / Tower */}
    <path
      d="M131 48V30L140 18L149 30V48"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Cross on steeple */}
    <path
      d="M140 8V18M136 12H144"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {/* Side wing */}
    <path
      d="M92 89V65L118 58M162 58L188 65V89"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    {/* Door and arched windows */}
    <path
      d="M135 89V75C135 72.2 137.2 70 140 70C142.8 70 145 72.2 145 75V89"
      stroke="currentColor"
      strokeWidth="1.3"
    />
    <circle cx="140" cy="57" r="3.5" stroke="currentColor" strokeWidth="1.2" />
    <path
      d="M104 80V74M109 80V74M171 80V74M176 80V74"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

export const ChurchMiniThumb: React.FC<{ variant?: number }> = ({ variant = 0 }) => {
  const bg = variant % 2 === 0 ? 'from-sky-100 to-blue-200' : 'from-amber-100 to-orange-200';
  const roof = variant % 2 === 0 ? '#1E3A8A' : '#9A3412';
  const wall = variant % 2 === 0 ? '#FFFFFF' : '#FFFBEB';
  return (
    <div
      className={`flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-b ${bg} border border-slate-200/80`}
    >
      <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
        <rect x="0" y="34" width="64" height="10" fill="#BBF7D0" />
        <rect x="16" y="19" width="32" height="16" fill={wall} stroke="#CBD5E1" strokeWidth="1" />
        <polygon points="13,20 32,10 51,20" fill={roof} />
        <rect x="28" y="8" width="8" height="12" fill={wall} stroke="#CBD5E1" strokeWidth="0.8" />
        <polygon points="27,9 32,3 37,9" fill={roof} />
        <path d="M32 0.5V3.5M30.5 2H33.5" stroke={roof} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M29 35V27C29 25.3 30.3 24 32 24C33.7 24 35 25.3 35 27V35Z" fill="#94A3B8" />
      </svg>
    </div>
  );
};
