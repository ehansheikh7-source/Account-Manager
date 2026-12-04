import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;

const app = getApps().some((a) => a.name === '[DEFAULT]')
  ? getApp()
  : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the access token in memory ONLY (never in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let cachedTokenExpiresAt = 0;
let needsExplicitConsent = false;
let gisLoadPromise: Promise<boolean> | null = null;
let silentRefreshPromise: Promise<string | null> | null = null;

function hasDriveFileScope(scopeStr?: string): boolean {
  if (!scopeStr) return true;
  const scopes = scopeStr.split(/\s+/);
  return (
    scopes.includes('https://www.googleapis.com/auth/drive.file') ||
    scopes.includes('https://www.googleapis.com/auth/drive')
  );
}

export type DriveSignInFailureReason =
  | 'popup_blocked'
  | 'popup_closed'
  | 'unauthorized_domain'
  | 'network'
  | 'offline'
  | 'redirect_started'
  | 'unknown';

export class DriveSignInError extends Error {
  reason: DriveSignInFailureReason;
  code?: string;

  constructor(reason: DriveSignInFailureReason, message: string, code?: string) {
    super(message);
    this.name = 'DriveSignInError';
    this.reason = reason;
    this.code = code;
  }
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number | string;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

interface GisWindow {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          hint?: string;
          prompt?: string;
          callback: (response: GisTokenResponse) => void;
          error_callback?: (error: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
      };
    };
  };
}

function isGisReady(): boolean {
  if (typeof window === 'undefined') return false;
  const gisWin = window as unknown as GisWindow;
  return Boolean(gisWin.google?.accounts?.oauth2?.initTokenClient);
}

function isTopLevelWindow(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export function loadGisScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (isGisReady()) {
    return Promise.resolve(true);
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisLoadPromise = null;
          resolve(false);
        },
        { once: true }
      );
      window.setTimeout(() => resolve(isGisReady()), 3000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      gisLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export class DriveAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export class DriveApiError extends Error {
  status: number;
  reason: string;
  detail: string;
  isNetworkError: boolean;

  constructor(params: {
    status: number;
    reason: string;
    detail: string;
    message: string;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'DriveApiError';
    this.status = params.status;
    this.reason = params.reason;
    this.detail = params.detail;
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

export function getDriveApiEnableUrl(detail?: string): string {
  const match = detail?.match(
    /https:\/\/console\.(?:developers|cloud)\.google\.com\/[^\s"'<>]+/
  );
  if (match && match[0]) {
    return match[0].replace(/[.,;)]+$/, '');
  }
  return `https://console.cloud.google.com/apis/library/drive.googleapis.com?project=${encodeURIComponent(
    firebaseConfig.projectId
  )}`;
}

function classifyFirebaseSignInError(err: unknown): DriveSignInError {
  if (err instanceof DriveSignInError) return err;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : String(err ?? 'Unknown sign-in error');

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return new DriveSignInError('offline', msg, code);
  }
  if (code === 'auth/popup-blocked') {
    return new DriveSignInError('popup_blocked', msg, code);
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new DriveSignInError('popup_closed', msg, code);
  }
  if (code === 'auth/unauthorized-domain') {
    return new DriveSignInError('unauthorized_domain', msg, code);
  }
  if (code === 'auth/network-request-failed') {
    return new DriveSignInError('network', msg, code);
  }
  return new DriveSignInError('unknown', msg, code);
}

function requestInteractiveTokenViaGis(
  loginHint?: string,
  promptMode: '' | 'select_account' | 'consent' = ''
): Promise<string> {
  const clientId = firebaseConfig.oAuthClientId;
  const gisWin = window as unknown as GisWindow;
  const initTokenClient = gisWin.google?.accounts?.oauth2?.initTokenClient;

  if (!clientId || !initTokenClient) {
    return Promise.reject(
      new DriveSignInError('unknown', 'Google Identity client is not initialized.')
    );
  }

  const hint = loginHint?.trim() || auth.currentUser?.email || undefined;

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const finishResolve = (token: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(token);
    };
    const finishReject = (err: DriveSignInError) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(err);
    };

    const timer = window.setTimeout(() => {
      finishReject(new DriveSignInError('popup_closed', 'Google authorization timed out.'));
    }, 120000);

    try {
      const tokenClient = initTokenClient({
        client_id: clientId,
        scope: SCOPES.join(' '),
        hint,
        prompt: promptMode,
        callback: (resp) => {
          if (resp?.access_token && !resp.error) {
            if (!hasDriveFileScope(resp.scope)) {
              needsExplicitConsent = true;
              cachedAccessToken = null;
              cachedTokenExpiresAt = 0;
              finishReject(
                new DriveSignInError(
                  'unknown',
                  'Google Drive file permission was not granted.',
                  'insufficient_scope'
                )
              );
              return;
            }
            needsExplicitConsent = false;
            const ttlSec = Number(resp.expires_in) || 3000;
            cachedAccessToken = resp.access_token;
            cachedTokenExpiresAt = Date.now() + Math.max(ttlSec - 120, 300) * 1000;
            finishResolve(resp.access_token);
            return;
          }
          const errCode = resp?.error || 'oauth_error';
          const errMsg = resp?.error_description || errCode;
          if (errCode === 'access_denied') {
            finishReject(new DriveSignInError('popup_closed', errMsg, errCode));
          } else {
            finishReject(new DriveSignInError('unknown', errMsg, errCode));
          }
        },
        error_callback: (err) => {
          const errType = err?.type || 'gis_error';
          const errMsg = err?.message || errType;
          if (errType === 'popup_failed_to_open') {
            finishReject(new DriveSignInError('popup_blocked', errMsg, errType));
          } else if (errType === 'popup_closed') {
            finishReject(new DriveSignInError('popup_closed', errMsg, errType));
          } else {
            finishReject(new DriveSignInError('unknown', errMsg, errType));
          }
        },
      });
      tokenClient.requestAccessToken({ prompt: promptMode, hint });
    } catch (e) {
      finishReject(
        new DriveSignInError('unknown', e instanceof Error ? e.message : 'GIS request failed')
      );
    }
  });
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  // Preload GIS script when online so user-click token requests preserve user gesture
  if (typeof navigator === 'undefined' || navigator.onLine) {
    void loadGisScript();
  }

  // Recover access token if user returned from a Firebase redirect login (e.g. standalone PWA)
  void getRedirectResult(auth)
    .then((result) => {
      if (!result) return;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        cachedTokenExpiresAt = Date.now() + 50 * 60 * 1000;
        onAuthSuccess?.(result.user, cachedAccessToken);
      }
    })
    .catch((err) => {
      console.warn('Redirect sign-in result ignored:', err);
    });

  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken && Date.now() < cachedTokenExpiresAt) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        cachedTokenExpiresAt = 0;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      cachedTokenExpiresAt = 0;
      onAuthFailure?.(null);
    }
  });
};

export const googleSignIn = async (
  loginHint?: string
): Promise<{ user: User | null; email: string; displayName?: string | null; accessToken: string }> => {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new DriveSignInError('offline', 'Device is offline.');
  }

  try {
    isSigningIn = true;
    const authProvider = new GoogleAuthProvider();
    for (const scope of SCOPES) {
      authProvider.addScope(scope);
    }
    if (loginHint && loginHint.trim()) {
      authProvider.setCustomParameters({ login_hint: loginHint.trim() });
    } else {
      authProvider.setCustomParameters({ prompt: 'select_account' });
    }

    try {
      const result = await signInWithPopup(auth, authProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      let accessToken = credential?.accessToken ?? null;
      if (!accessToken) {
        accessToken = await trySilentRefreshAccessToken(
          result.user.email || loginHint || undefined
        );
      }
      if (!accessToken) {
        throw new DriveSignInError(
          'unknown',
          'Failed to obtain Google Drive access token from sign-in.'
        );
      }

      cachedAccessToken = accessToken;
      cachedTokenExpiresAt = Date.now() + 50 * 60 * 1000;
      return {
        user: result.user,
        email: result.user.email || loginHint || '',
        displayName: result.user.displayName,
        accessToken,
      };
    } catch (popupErr) {
      const classified = classifyFirebaseSignInError(popupErr);
      if (
        isTopLevelWindow() &&
        (classified.reason === 'popup_blocked' ||
          classified.code === 'auth/operation-not-supported-in-this-environment')
      ) {
        await signInWithRedirect(auth, authProvider);
        throw new DriveSignInError('redirect_started', 'Redirecting for Google sign-in.');
      }
      throw classified;
    }
  } finally {
    isSigningIn = false;
  }
};

/**
 * Reconnects Google Drive OAuth access for an already-linked account (e.g. clicking "Upload Now").
 * Uses preloaded Google Identity Services directly inside the user click gesture when available,
 * avoiding Firebase Auth popup/iframe handler issues.
 */
export const reconnectDriveAccess = async (
  loginHint?: string
): Promise<{ user: User | null; email: string; displayName?: string | null; accessToken: string }> => {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new DriveSignInError('offline', 'Device is offline.');
  }

  const existing = await getAccessToken();
  if (existing) {
    return {
      user: auth.currentUser,
      email: auth.currentUser?.email || loginHint || '',
      displayName: auth.currentUser?.displayName,
      accessToken: existing,
    };
  }

  const targetHint = loginHint?.trim() || auth.currentUser?.email || undefined;
  if (isGisReady() && firebaseConfig.oAuthClientId) {
    const promptMode = needsExplicitConsent ? 'consent' : '';
    try {
      const token = await requestInteractiveTokenViaGis(targetHint, promptMode);
      return {
        user: auth.currentUser,
        email: auth.currentUser?.email || targetHint || '',
        displayName: auth.currentUser?.displayName,
        accessToken: token,
      };
    } catch (gisErr) {
      if (
        gisErr instanceof DriveSignInError &&
        gisErr.reason === 'popup_blocked' &&
        isTopLevelWindow()
      ) {
        const authProvider = new GoogleAuthProvider();
        for (const scope of SCOPES) {
          authProvider.addScope(scope);
        }
        if (targetHint) {
          authProvider.setCustomParameters({ login_hint: targetHint });
        }
        await signInWithRedirect(auth, authProvider);
        throw new DriveSignInError('redirect_started', 'Redirecting for Google sign-in.');
      }
      throw gisErr;
    }
  }

  return googleSignIn(targetHint);
};

export const getAccessToken = async (): Promise<string | null> => {
  if (cachedAccessToken && Date.now() < cachedTokenExpiresAt) {
    return cachedAccessToken;
  }
  cachedAccessToken = null;
  cachedTokenExpiresAt = 0;
  return null;
};

export const trySilentRefreshAccessToken = async (
  loginHint?: string
): Promise<string | null> => {
  const existing = await getAccessToken();
  if (existing) return existing;

  const clientId = firebaseConfig.oAuthClientId;
  if (!clientId || typeof navigator === 'undefined' || !navigator.onLine) {
    return null;
  }

  if (silentRefreshPromise) return silentRefreshPromise;

  silentRefreshPromise = (async () => {
    try {
      const loaded = await loadGisScript();
      const gisWin = window as unknown as GisWindow;
      const initTokenClient = gisWin.google?.accounts?.oauth2?.initTokenClient;
      if (!loaded || !initTokenClient) {
        return null;
      }

      const hint = loginHint?.trim() || auth.currentUser?.email || undefined;

      return await new Promise<string | null>((resolve) => {
        let settled = false;
        const finish = (token: string | null) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(token);
        };

        const timer = window.setTimeout(() => finish(null), 2500);

        try {
          const tokenClient = initTokenClient({
            client_id: clientId,
            scope: SCOPES.join(' '),
            hint,
            prompt: 'none',
            callback: (resp) => {
              if (resp?.access_token && !resp.error && hasDriveFileScope(resp.scope)) {
                needsExplicitConsent = false;
                const ttlSec = Number(resp.expires_in) || 3000;
                cachedAccessToken = resp.access_token;
                cachedTokenExpiresAt = Date.now() + Math.max(ttlSec - 120, 300) * 1000;
                finish(resp.access_token);
              } else {
                finish(null);
              }
            },
            error_callback: () => finish(null),
          });
          tokenClient.requestAccessToken({ prompt: 'none', hint });
        } catch {
          finish(null);
        }
      });
    } catch {
      return null;
    } finally {
      silentRefreshPromise = null;
    }
  })();

  return silentRefreshPromise;
};

export const clearCachedAccessToken = () => {
  cachedAccessToken = null;
  cachedTokenExpiresAt = 0;
};

export const logoutGoogle = async (): Promise<void> => {
  cachedAccessToken = null;
  cachedTokenExpiresAt = 0;
  await auth.signOut();
};

export const AUTO_BACKUP_FILENAME = 'hisab-khata-auto-backup.json';

export interface DriveUploadResult {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface DriveBackupFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
}

interface DriveApiErrorBody {
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

async function driveFetch(input: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Network request failed';
    throw new DriveApiError({
      status: 0,
      reason: 'network_error',
      detail,
      message: `Google Drive network error: ${detail}`,
      isNetworkError: true,
    });
  }
}

async function inspectDriveError(response: Response): Promise<{
  reason: string;
  message: string;
}> {
  const raw = await response.text().catch(() => '');
  try {
    const parsed = JSON.parse(raw) as DriveApiErrorBody;
    const reason = parsed?.error?.errors?.[0]?.reason || '';
    const message = parsed?.error?.message || raw || `HTTP ${response.status}`;
    return { reason, message };
  } catch {
    return { reason: '', message: raw || `HTTP ${response.status}` };
  }
}

function throwForDriveAuthOrHttpError(
  status: number,
  reason: string,
  message: string,
  operation: string
): never {
  if (status === 401 || reason === 'authError' || reason === 'insufficientPermissions') {
    cachedAccessToken = null;
    cachedTokenExpiresAt = 0;
    if (reason === 'insufficientPermissions') {
      needsExplicitConsent = true;
    }
    throw new DriveAuthError(`Google Drive authentication error (${status}: ${reason || message})`);
  }
  throw new DriveApiError({
    status,
    reason,
    detail: message,
    message: `${operation} (${status}): ${message}`,
  });
}

export async function uploadFileToGoogleDrive(params: {
  blob: Blob;
  fileName: string;
  mimeType: string;
  description?: string;
}): Promise<DriveUploadResult> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new DriveAuthError('No active Google Drive access token.');
  }

  const boundary = `hisab_khata_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const metadata = {
    name: params.fileName,
    mimeType: params.mimeType,
    ...(params.description ? { description: params.description } : {}),
  };

  const metadataPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n`;

  const fileHeaderPart =
    `--${boundary}\r\n` +
    `Content-Type: ${params.mimeType}\r\n\r\n`;

  const closingBoundary = `\r\n--${boundary}--`;

  const multipartBody = new Blob(
    [metadataPart, fileHeaderPart, params.blob, closingBoundary],
    { type: `multipart/related; boundary=${boundary}` }
  );
  const bodyBuffer = await multipartBody.arrayBuffer();

  const response = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: bodyBuffer,
    }
  );

  if (!response.ok) {
    const { reason, message } = await inspectDriveError(response);
    throwForDriveAuthOrHttpError(response.status, reason, message, 'Google Drive upload failed');
  }

  const result = (await response.json()) as DriveUploadResult;
  return result;
}

export async function findLatestBackupFileInDrive(): Promise<DriveBackupFileMeta | null> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new DriveAuthError('No active Google Drive access token.');
  }

  const query = encodeURIComponent(
    `name = '${AUTO_BACKUP_FILENAME}' and trashed = false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=modifiedTime desc&pageSize=1&spaces=drive&fields=files(id,name,modifiedTime)`;

  const response = await driveFetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const { reason, message } = await inspectDriveError(response);
    throwForDriveAuthOrHttpError(response.status, reason, message, 'Google Drive search failed');
  }

  const data = (await response.json()) as { files?: DriveBackupFileMeta[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function downloadBackupFromDrive(fileId: string): Promise<unknown> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new DriveAuthError('No active Google Drive access token.');
  }

  const response = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    const { reason, message } = await inspectDriveError(response);
    throwForDriveAuthOrHttpError(response.status, reason, message, 'Google Drive download failed');
  }

  return response.json();
}

export async function upsertAutoBackupToDrive(params: {
  payload: unknown;
  existingFileId?: string | null;
  description?: string;
}): Promise<DriveUploadResult> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new DriveAuthError('No active Google Drive access token.');
  }

  const jsonString = JSON.stringify(params.payload);
  const jsonBlob = new Blob([jsonString], {
    type: 'application/json;charset=utf-8',
  });

  let targetFileId = params.existingFileId || null;
  if (!targetFileId) {
    const existing = await findLatestBackupFileInDrive();
    if (existing) {
      targetFileId = existing.id;
    }
  }

  if (targetFileId) {
    const patchRes = await driveFetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(targetFileId)}?uploadType=media&fields=id,name,modifiedTime,webViewLink`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: jsonString,
      }
    );

    if (patchRes.ok) {
      return (await patchRes.json()) as DriveUploadResult;
    }

    if (patchRes.status === 404 || patchRes.status === 400) {
      // File was deleted or invalid; fall through to create a fresh file
    } else {
      const { reason, message } = await inspectDriveError(patchRes);
      if (patchRes.status === 401 || reason === 'authError' || reason === 'insufficientPermissions') {
        throwForDriveAuthOrHttpError(
          patchRes.status,
          reason,
          message,
          'Google Drive backup update failed'
        );
      }
      // File-level 403 (e.g. file created by an earlier OAuth client or different account):
      // fall through to create a fresh file owned by this session/client.
      if (patchRes.status !== 403) {
        throw new DriveApiError({
          status: patchRes.status,
          reason,
          detail: message,
          message: `Google Drive backup update failed (${patchRes.status}): ${message}`,
        });
      }
    }
  }

  return uploadFileToGoogleDrive({
    blob: jsonBlob,
    fileName: AUTO_BACKUP_FILENAME,
    mimeType: 'application/json',
    description: params.description || 'Hisab Khata automatic cloud ledger backup',
  });
}

