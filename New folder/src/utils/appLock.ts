import { AppLockConfig } from '../types/ledger';
import { normalizeDigits } from './formatters';

const APP_LOCK_STORAGE_KEY = 'hisab_khata_app_lock_v1';

const DEFAULT_LOCK_CONFIG: AppLockConfig = {
  enabled: false,
  username: '',
  salt: '',
  passwordHash: '',
  remembered: false,
  recoveryPhoneSalt: '',
  recoveryPhoneHash: '',
  recoveryPhoneHint: '',
};

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const bytes = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqualHex(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  let diff = 0;
  for (let i = 0; i < aHex.length; i += 1) {
    diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveSecretHash(secret: string, saltHex: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const saltBytes = hexToBytes(saltHex);
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes.buffer as ArrayBuffer,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(derived));
  }

  // Fallback non-subtle deterministic mixing only if subtle crypto is unavailable
  const input = `${saltHex}:${secret}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function generateSaltHex(): string {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function normalizeRecoveryPhone(rawPhone: string): string {
  const asciiDigits = normalizeDigits(rawPhone).replace(/\D/g, '');
  if (asciiDigits.startsWith('880') && asciiDigits.length === 13) {
    return `0${asciiDigits.slice(3)}`;
  }
  return asciiDigits;
}

export function isValidRecoveryPhone(rawPhone: string): boolean {
  const normalized = normalizeRecoveryPhone(rawPhone);
  return normalized.length >= 6 && normalized.length <= 15;
}

export function maskPhoneNumber(rawPhone: string): string {
  const normalized = normalizeRecoveryPhone(rawPhone);
  if (!normalized) return '';
  if (normalized.length >= 7) {
    return `${normalized.slice(0, 3)}••••${normalized.slice(-4)}`;
  }
  if (normalized.length >= 4) {
    return `${normalized.slice(0, 2)}•••${normalized.slice(-2)}`;
  }
  return '••••';
}

export async function createAppLockConfig(
  username: string,
  password: string,
  recoveryPhone: string
): Promise<AppLockConfig> {
  const cleanUsername = username.trim();
  const normalizedPhone = normalizeRecoveryPhone(recoveryPhone);

  const salt = generateSaltHex();
  const passwordHash = await deriveSecretHash(password, salt);

  const recoveryPhoneSalt = normalizedPhone ? generateSaltHex() : '';
  const recoveryPhoneHash = normalizedPhone
    ? await deriveSecretHash(normalizedPhone, recoveryPhoneSalt)
    : '';
  const recoveryPhoneHint = normalizedPhone ? maskPhoneNumber(normalizedPhone) : '';

  return {
    enabled: true,
    username: cleanUsername,
    salt,
    passwordHash,
    remembered: false,
    recoveryPhoneSalt,
    recoveryPhoneHash,
    recoveryPhoneHint,
  };
}

export async function verifyAppLockCredentials(
  config: AppLockConfig,
  username: string,
  password: string
): Promise<boolean> {
  if (!config.enabled) return true;
  if (!config.username || !config.salt || !config.passwordHash) return false;
  if (username.trim() !== config.username) return false;

  const candidateHash = await deriveSecretHash(password, config.salt);
  return timingSafeEqualHex(candidateHash, config.passwordHash);
}

export async function verifyRecoveryPhone(
  config: AppLockConfig,
  phoneInput: string
): Promise<boolean> {
  if (!config.enabled || !config.recoveryPhoneSalt || !config.recoveryPhoneHash) {
    return false;
  }
  const normalized = normalizeRecoveryPhone(phoneInput);
  if (!normalized) return false;

  const candidateHash = await deriveSecretHash(normalized, config.recoveryPhoneSalt);
  return timingSafeEqualHex(candidateHash, config.recoveryPhoneHash);
}

export async function resetAppLockPassword(
  config: AppLockConfig,
  phoneInput: string,
  newPassword: string
): Promise<AppLockConfig | null> {
  const phoneValid = await verifyRecoveryPhone(config, phoneInput);
  if (!phoneValid || !newPassword) {
    return null;
  }

  const nextSalt = generateSaltHex();
  const nextHash = await deriveSecretHash(newPassword, nextSalt);

  return {
    ...config,
    salt: nextSalt,
    passwordHash: nextHash,
  };
}

export function loadAppLock(): AppLockConfig {
  try {
    const raw = localStorage.getItem(APP_LOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppLockConfig>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_LOCK_CONFIG;
    const enabled = Boolean(
      parsed.enabled &&
        typeof parsed.username === 'string' &&
        parsed.username.trim() &&
        typeof parsed.salt === 'string' &&
        parsed.salt &&
        typeof parsed.passwordHash === 'string' &&
        parsed.passwordHash
    );
    return {
      enabled,
      username: typeof parsed.username === 'string' ? parsed.username : '',
      salt: typeof parsed.salt === 'string' ? parsed.salt : '',
      passwordHash: typeof parsed.passwordHash === 'string' ? parsed.passwordHash : '',
      remembered: Boolean(enabled && parsed.remembered),
      recoveryPhoneSalt:
        typeof parsed.recoveryPhoneSalt === 'string' ? parsed.recoveryPhoneSalt : '',
      recoveryPhoneHash:
        typeof parsed.recoveryPhoneHash === 'string' ? parsed.recoveryPhoneHash : '',
      recoveryPhoneHint:
        typeof parsed.recoveryPhoneHint === 'string' ? parsed.recoveryPhoneHint : '',
    };
  } catch {
    return DEFAULT_LOCK_CONFIG;
  }
}

export function saveAppLock(config: AppLockConfig): void {
  try {
    localStorage.setItem(APP_LOCK_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}
