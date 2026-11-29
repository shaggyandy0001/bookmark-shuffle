import * as AuthSession from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';

import { X_CLIENT_ID, X_DISCOVERY } from '../config';

const STORAGE_KEY = 'x_oauth_tokens_v1';

export type StoredTokens = {
  accessToken: string;
  refreshToken?: string;
  /** Epoch milliseconds. */
  expiresAt?: number;
};

function fromResponse(res: AuthSession.TokenResponse, previous?: StoredTokens): StoredTokens {
  return {
    accessToken: res.accessToken,
    refreshToken: res.refreshToken ?? previous?.refreshToken,
    expiresAt: res.expiresIn ? (res.issuedAt + res.expiresIn) * 1000 : undefined,
  };
}

export async function loadTokens(): Promise<StoredTokens | null> {
  const raw = await SecureStore.getItemAsync(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredTokens;
  } catch {
    return null;
  }
}

async function saveTokens(tokens: StoredTokens): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}

/** Exchanges the authorization code plus PKCE verifier for tokens and stores them. */
export async function exchangeCode(
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<StoredTokens> {
  const res = await AuthSession.exchangeCodeAsync(
    { clientId: X_CLIENT_ID, code, redirectUri, extraParams: { code_verifier: codeVerifier } },
    X_DISCOVERY,
  );
  const tokens = fromResponse(res);
  await saveTokens(tokens);
  return tokens;
}

// X refresh tokens are single use, so concurrent callers must share one refresh.
let refreshInFlight: Promise<StoredTokens> | null = null;

function refresh(current: StoredTokens): Promise<StoredTokens> {
  if (!current.refreshToken) {
    return Promise.reject(new Error('Your X session expired. Please sign in again.'));
  }
  refreshInFlight ??= AuthSession.refreshAsync(
    { clientId: X_CLIENT_ID, refreshToken: current.refreshToken },
    X_DISCOVERY,
  )
    .then(async (res) => {
      const next = fromResponse(res, current);
      await saveTokens(next);
      return next;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

/**
 * Returns a usable access token, refreshing it first when it is about to
 * expire (or when `force` is set after a 401).
 */
export async function getFreshAccessToken(force = false): Promise<string> {
  const tokens = await loadTokens();
  if (!tokens) throw new Error('Not signed in.');
  const expiring = tokens.expiresAt !== undefined && tokens.expiresAt - Date.now() < 60_000;
  if (force || expiring) return (await refresh(tokens)).accessToken;
  return tokens.accessToken;
}

/** Best-effort token revocation on sign out. */
export async function revokeTokens(): Promise<void> {
  const tokens = await loadTokens();
  if (!tokens) return;
  try {
    await AuthSession.revokeAsync(
      { clientId: X_CLIENT_ID, token: tokens.refreshToken ?? tokens.accessToken },
      X_DISCOVERY,
    );
  } catch {
    // The local tokens are cleared regardless.
  }
}
