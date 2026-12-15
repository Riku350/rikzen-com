import { isSafeHttpUrl } from '../lib/validation';

interface RikzenLogoProps {
  logoUrl?: string;
  companyName?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

/**
 * Clean, minimal geometric brand mark for RIKZEN using a single primary blue accent
 * paired with crisp dark navy wordmark typography.
 */
export function RikzenLogo({
  logoUrl,
  companyName = 'RIKZEN',
  size = 'md',
  showWordmark = true,
}: RikzenLogoProps) {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-9 h-9' : 'w-8 h-8';
  const textClass =
    size === 'sm'
      ? 'text-base font-bold tracking-[0.06em]'
      : size === 'lg'
        ? 'text-xl font-bold tracking-[0.06em]'
        : 'text-lg font-bold tracking-[0.06em]';

  const validCustomLogo = logoUrl && isSafeHttpUrl(logoUrl) ? logoUrl : '';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      {validCustomLogo ? (
        <img
          src={validCustomLogo}
          alt={`${companyName} logo`}
          referrerPolicy="no-referrer"
          className={`${iconDim} rounded-md object-contain`}
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${iconDim} shrink-0`}
          aria-hidden="true"
        >
          <rect x="2" y="2" width="32" height="32" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.25" />
          <path
            d="M14.5 14L9.5 9M21.5 14L26.5 9M13.5 18L7.5 16.5M22.5 18L28.5 16.5M13.5 20.5L7.5 22.5M22.5 20.5L28.5 22.5M15 23.5L10.5 28.5M21 23.5L25.5 28.5"
            stroke="#2563EB"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <polygon points="18,10.5 22.5,17 18,25.5 13.5,17" fill="#2563EB" />
          <polygon points="18,10.5 22.5,17 18,17" fill="#F472B6" fillOpacity="0.85" />
          <circle cx="18" cy="17" r="2.1" fill="#E63946" />
          <circle cx="18" cy="17" r="0.85" fill="#FFFFFF" />
        </svg>
      )}
      {showWordmark && (
        <span className={`${textClass} text-slate-900 font-[var(--font-display)]`}>
          {companyName}
        </span>
      )}
    </span>
  );
}
