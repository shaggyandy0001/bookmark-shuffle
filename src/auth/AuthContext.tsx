import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { getMe, XApiError } from '../api/x';
import type { XUser } from '../api/x';
import { X_CLIENT_ID, X_DISCOVERY, X_SCOPES } from '../config';
import { DEMO_USER } from '../demo/sampleBookmarks';
import { clearTokens, exchangeCode, getFreshAccessToken, loadTokens, revokeTokens } from './tokens';

// Closes the auth popup on web. A no-op on iOS and Android.
WebBrowser.maybeCompleteAuthSession();

type Status = 'loading' | 'signedOut' | 'signedIn' | 'demo';

type AuthValue = {
  status: Status;
  user: XUser | null;
  error: string | null;
  /** The exact URI to register as a callback URL in the X developer portal. */
  redirectUri: string;
  isConfigured: boolean;
  signInReady: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  startDemo: () => void;
  /** Runs an API call with a valid token, retrying once after a refresh on 401. */
  withToken: <T>(call: (accessToken: string) => Promise<T>) => Promise<T>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<XUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const redirectUri = useMemo(
    () => AuthSession.makeRedirectUri({ scheme: 'bookmarkshuffle', path: 'redirect' }),
    [],
  );

  // useAuthRequest generates the PKCE code verifier and S256 challenge, plus `state`.
  const [request, , promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: X_CLIENT_ID || 'missing-client-id',
      redirectUri,
      scopes: X_SCOPES,
      usePKCE: true,
      responseType: AuthSession.ResponseType.Code,
    },
    X_DISCOVERY,
  );

  const signOut = useCallback(async () => {
    try {
      await revokeTokens();
      await clearTokens();
    } catch {
      // Signing out locally must always succeed, even if storage or the network fails.
    } finally {
      setUser(null);
      setStatus('signedOut');
    }
  }, []);

  const withToken = useCallback(
    async <T,>(call: (accessToken: string) => Promise<T>): Promise<T> => {
      try {
        return await call(await getFreshAccessToken());
      } catch (e) {
        if (!(e instanceof XApiError) || e.status !== 401) throw e;
        try {
          return await call(await getFreshAccessToken(true));
        } catch (retryError) {
          await clearTokens();
          setUser(null);
          setStatus('signedOut');
          setError('Your X session expired. Please sign in again.');
          throw retryError;
        }
      }
    },
    [],
  );

  // Restore a previous session on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!(await loadTokens())) {
          if (!cancelled) setStatus('signedOut');
          return;
        }
        const me = await withToken(getMe);
        if (cancelled) return;
        setUser(me);
        setStatus('signedIn');
      } catch (e) {
        if (cancelled) return;
        setStatus('signedOut');
        setError(e instanceof Error ? e.message : 'Could not restore your session.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [withToken]);

  const signIn = useCallback(async () => {
    if (!request) return;
    setError(null);
    try {
      const result = await promptAsync();
      if (result.type === 'cancel' || result.type === 'dismiss') return;
      if (result.type !== 'success' || !result.params.code) {
        const reason = result.type === 'error' ? result.error?.message : undefined;
        throw new Error(reason ?? 'X sign-in did not complete.');
      }
      if (!request.codeVerifier) throw new Error('Missing PKCE code verifier.');
      const tokens = await exchangeCode(result.params.code, request.codeVerifier, redirectUri);
      setUser(await getMe(tokens.accessToken));
      setStatus('signedIn');
    } catch (e) {
      await clearTokens();
      setError(e instanceof Error ? e.message : 'X sign-in failed.');
    }
  }, [promptAsync, request, redirectUri]);

  const startDemo = useCallback(() => {
    setError(null);
    setUser(DEMO_USER);
    setStatus('demo');
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      error,
      redirectUri,
      isConfigured: X_CLIENT_ID.length > 0,
      signInReady: request !== null,
      signIn,
      signOut,
      startDemo,
      withToken,
    }),
    [status, user, error, redirectUri, request, signIn, signOut, startDemo, withToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
