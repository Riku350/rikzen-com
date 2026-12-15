import type { SocialPlatform } from '../types/rikzen';

interface IconProps {
  className?: string;
}

/**
 * Official-style recognizable WhatsApp brand mark.
 * Uses WhatsApp brand green (#25D366) by default, or currentColor when monochrome is requested.
 */
export function WhatsAppBrandIcon({
  className = 'w-5 h-5',
  monochrome = false,
}: IconProps & { monochrome?: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {!monochrome && <circle cx="16" cy="16" r="16" fill="#25D366" />}
      <path
        d="M23.47 8.51A10.45 10.45 0 0 0 16.05 5.4c-5.78 0-10.49 4.7-10.49 10.49 0 1.85.48 3.65 1.4 5.24L5.47 26.6l5.6-1.47a10.47 10.47 0 0 0 4.98 1.27h.01c5.78 0 10.49-4.7 10.49-10.49 0-2.8-1.09-5.43-3.08-7.4Zm-7.42 16.12h-.01a8.7 8.7 0 0 1-4.44-1.22l-.32-.19-3.32.87.89-3.24-.21-.33a8.68 8.68 0 0 1-1.33-4.63c0-4.8 3.91-8.71 8.72-8.71 2.33 0 4.52.91 6.16 2.55a8.66 8.66 0 0 1 2.55 6.17c0 4.81-3.91 8.73-8.7 8.73Zm4.78-6.53c-.26-.13-1.55-.76-1.79-.85-.24-.09-.41-.13-.59.13-.17.26-.68.85-.83 1.03-.15.17-.31.2-.57.07-.26-.13-1.11-.41-2.11-1.3-.78-.7-1.31-1.56-1.46-1.82-.15-.26-.02-.4.11-.53.12-.12.26-.31.39-.46.13-.15.17-.26.26-.44.09-.17.04-.33-.02-.46-.07-.13-.59-1.42-.81-1.95-.21-.51-.43-.44-.59-.45h-.5c-.17 0-.46.07-.7.33-.24.26-.92.9-.92 2.19s.94 2.54 1.07 2.71c.13.17 1.85 2.83 4.49 3.97.63.27 1.12.43 1.5.55.63.2 1.2.17 1.65.1.5-.08 1.55-.63 1.77-1.25.22-.61.22-1.14.15-1.25-.06-.11-.24-.17-.5-.3Z"
        fill={monochrome ? 'currentColor' : '#FFFFFF'}
      />
    </svg>
  );
}

export function InstagramBrandIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="5.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function FacebookBrandIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 21.5v-8.3h2.8l.42-3.25H13.5V7.88c0-.94.26-1.58 1.61-1.58h1.72V3.39c-.3-.04-1.32-.13-2.5-.13-2.48 0-4.18 1.51-4.18 4.29v2.4H7.35v3.25h2.8v8.3h3.35Z" />
    </svg>
  );
}

export function TelegramBrandIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M21.42 4.35a1.1 1.1 0 0 0-1.15-.16L3.1 11.15a1.05 1.05 0 0 0 .06 1.97l4.38 1.46 1.66 5.14a.95.95 0 0 0 1.56.41l2.44-2.34 4.27 3.16a1.1 1.1 0 0 0 1.72-.66l2.58-14.78a1.1 1.1 0 0 0-.35-1.16Zm-3.68 3.68-7.43 6.62-.34 2.9-.98-3.04 8.75-6.48Z" />
    </svg>
  );
}

export function DiscordBrandIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19.54 5.38A16.5 16.5 0 0 0 15.42 4.1a11.3 11.3 0 0 0-.52 1.07 15.3 15.3 0 0 0-5.8 0A11.3 11.3 0 0 0 8.58 4.1a16.5 16.5 0 0 0-4.12 1.28C1.84 9.31 1.13 13.14 1.48 16.92a16.7 16.7 0 0 0 5.04 2.55c.41-.56.77-1.15 1.08-1.78-.6-.23-1.17-.5-1.71-.82.14-.1.28-.21.42-.32 3.31 1.54 6.91 1.54 10.18 0 .14.11.28.22.42.32-.54.32-1.12.6-1.72.82.31.63.67 1.22 1.08 1.78a16.6 16.6 0 0 0 5.05-2.55c.41-4.38-.7-8.18-2.78-11.54ZM8.68 14.6c-.98 0-1.79-.91-1.79-2.02s.79-2.02 1.79-2.02 1.8.91 1.79 2.02c0 1.11-.79 2.02-1.79 2.02Zm6.64 0c-.98 0-1.79-.91-1.79-2.02s.79-2.02 1.79-2.02 1.8.91 1.79 2.02c0 1.11-.79 2.02-1.79 2.02Z" />
    </svg>
  );
}

export function EmailBrandIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect
        x="2.75"
        y="4.75"
        width="18.5"
        height="14.5"
        rx="2.75"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M3.75 7.25 12 13l8.25-5.75"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SocialPlatformIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'whatsapp':
      return <WhatsAppBrandIcon className={className} />;
    case 'instagram':
      return <InstagramBrandIcon className={`${className} text-[#E1306C]`} />;
    case 'facebook':
      return <FacebookBrandIcon className={`${className} text-[#1877F2]`} />;
    case 'telegram':
      return <TelegramBrandIcon className={`${className} text-[#229ED9]`} />;
    case 'discord':
      return <DiscordBrandIcon className={`${className} text-[#5865F2]`} />;
    case 'email':
      return <EmailBrandIcon className={`${className} text-blue-600`} />;
  }
}
