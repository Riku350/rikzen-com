/**
 * Validation synchronicity helpers aligned verbatim with firebase-blueprint.json
 * and firestore.rules constraints.
 */

export const LIMITS = {
  NAME_MAX: 100,
  CUSTOMER_NAME_MAX: 120,
  EMAIL_MAX: 200,
  WHATSAPP_MAX: 30,
  BUSINESS_NAME_MAX: 140,
  CATEGORY_MAX: 100,
  DESCRIPTION_MAX: 3000,
  PROJECT_DESC_MAX: 4000,
  REVIEW_TEXT_MAX: 1500,
  TITLE_MAX: 160,
  SLUG_MAX: 120,
  URL_MAX: 2048,
  SOCIAL_URL_MAX: 1000,
  NOTES_MAX: 2000,
  STATUS_NOTE_MAX: 500,
  MAX_ATTACHMENTS: 5,
  MAX_SCREENSHOTS: 12,
  MAX_VIDEOS: 6,
  MAX_TECH_STACK: 20,
} as const;

export const PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  SLUG: /^[a-z0-9-]+$/,
  DOC_ID: /^[a-zA-Z0-9_-]+$/,
  ENQUIRY_ID: /^RKZ-[0-9]{6}-[A-Z0-9]{4,8}$/,
  WHATSAPP: /^[+\d\s()-]{7,30}$/,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.length > LIMITS.URL_MAX) return false;
  if (
    /^\/uploads\/[a-zA-Z0-9._/-]+$/.test(trimmed) ||
    /^\/assets\/[a-zA-Z0-9._/-]+$/.test(trimmed) ||
    /^\/src\/assets\/[a-zA-Z0-9._/-]+$/.test(trimmed)
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeSocialUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('mailto:')) {
    return PATTERNS.EMAIL.test(trimmed.slice(7));
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeBannerButtonUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.length > LIMITS.URL_MAX) return false;
  if (trimmed === '/' || /^\/[a-zA-Z0-9._-][a-zA-Z0-9._/?=&%-]*$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isInternalRoute(url: string): boolean {
  const trimmed = url.trim();
  return trimmed === '/' || /^\/[a-zA-Z0-9._-][a-zA-Z0-9._/?=&%-]*$/.test(trimmed);
}

export function toSlug(input: string, maxLen = 100): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
  return base || `item-${Date.now()}`;
}

export function generateEnquiryId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `RKZ-${yy}${mm}${dd}-${suffix}`;
}

export function generateSafeDocId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${Date.now()}-${hex}`;
}

export function formatWhatsAppUrl(rawNumber: string, message?: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
