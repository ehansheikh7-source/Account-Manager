import { AppLanguage } from '../types/ledger';
import { isBengaliLanguage, resolveLocale } from './countries';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Converts Bengali digits (০-৯) in user input into ASCII digits (0-9)
 * so Bengali keyboards work smoothly for numeric amounts and phone search.
 */
export function normalizeDigits(value: string): string {
  let result = '';
  for (const ch of value) {
    const idx = BN_DIGITS.indexOf(ch);
    result += idx !== -1 ? EN_DIGITS[idx] : ch;
  }
  return result;
}

export function toBengaliDigits(value: string | number): string {
  const str = String(value);
  let result = '';
  for (const ch of str) {
    const idx = EN_DIGITS.indexOf(ch);
    result += idx !== -1 ? BN_DIGITS[idx] : ch;
  }
  return result;
}

export function formatDigits(value: string | number, lang: AppLanguage = 'en'): string {
  return isBengaliLanguage(lang) ? toBengaliDigits(value) : normalizeDigits(String(value));
}

export function formatNumber(amount: number, lang: AppLanguage = 'en'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const locale = resolveLocale(lang);
  try {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    const plain = safe.toFixed(2).replace(/\.00$/, '');
    return isBengaliLanguage(lang) ? toBengaliDigits(plain) : plain;
  }
}

export function formatNumberBn(amount: number): string {
  return formatNumber(amount, 'bn');
}

export function formatTaka(
  amount: number,
  options?: { showSign?: boolean; lang?: AppLanguage }
): string {
  const lang = options?.lang ?? 'en';
  const safe = Number.isFinite(amount) ? amount : 0;
  const absFormatted = formatNumber(Math.abs(safe), lang);
  if (options?.showSign) {
    if (safe > 0) return `+ ৳${absFormatted}`;
    if (safe < 0) return `- ৳${absFormatted}`;
  } else if (safe < 0) {
    return `-৳${absFormatted}`;
  }
  return `৳${absFormatted}`;
}

export function formatDate(isoDate: string, lang: AppLanguage = 'en'): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const locale = resolveLocale(lang);
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function formatDateBn(isoDate: string): string {
  return formatDate(isoDate, 'bn');
}

export function formatDateTime(isoDate: string, lang: AppLanguage = 'en'): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const locale = resolveLocale(lang);
  try {
    const datePart = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    const timePart = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
    return `${datePart} · ${timePart}`;
  } catch {
    return date.toLocaleString();
  }
}

export function formatDateTimeBn(isoDate: string): string {
  return formatDateTime(isoDate, 'bn');
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function sanitizePhoneHref(phone: string): string {
  const normalized = normalizeDigits(phone).replace(/[^\d+]/g, '');
  return normalized ? `tel:${normalized}` : '#';
}

export function buildSmsHref(phone: string, message: string): string | null {
  const normalized = normalizeDigits(phone).replace(/[^\d+]/g, '');
  if (!normalized) return null;
  return `sms:${normalized}?body=${encodeURIComponent(message)}`;
}
