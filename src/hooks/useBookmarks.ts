import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { fetchBookmarksPage, XApiError } from '../api/x';
import type { Bookmark } from '../api/x';
import { useAuth } from '../auth/AuthContext';
import { MAX_BOOKMARK_PAGES } from '../config';
import { DEMO_BOOKMARKS } from '../demo/sampleBookmarks';
import { newSeed, shuffle } from '../lib/shuffle';

type Cache = { items: Bookmark[]; nextToken?: string; savedAt: number };

type Busy = 'idle' | 'initial' | 'refreshing' | 'more' | 'all';

const cacheKey = (userId: string) => `bookmarks_cache_v1:${userId}`;

function appendUnique(existing: Bookmark[], incoming: Bookmark[]): Bookmark[] {
  const seen = new Set(existing.map((b) => b.id));
  return existing.concat(incoming.filter((b) => !seen.has(b.id)));
}

function formatError(e: unknown): string {
  if (e instanceof XApiError && e.status === 429 && e.resetAt) {
    const time = new Date(e.resetAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `X rate limit reached for bookmarks. Try again after ${time}.`;
  }
  return e instanceof Error ? e.message : 'Something went wrong loading bookmarks.';
}

export function useBookmarks() {
  const { user, status, withToken } = useAuth();
  const isDemo = status === 'demo';
  const userId = user?.id;

  const [items, setItems] = useState<Bookmark[]>([]);
  const [nextToken, setNextToken] = useState<string | undefined>();
  const [busy, setBusy] = useState<Busy>('initial');
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [seed, setSeed] = useState<number | null>(null);

  // Mirrors of state for use inside async loops, where closures would be stale.
  const itemsRef = useRef(items);
  const nextTokenRef = useRef(nextToken);
  const busyRef = useRef(false);

  const commit = useCallback(
    (nextItems: Bookmark[], token: string | undefined) => {
      itemsRef.current = nextItems;
      nextTokenRef.current = token;
      setItems(nextItems);
      setNextToken(token);
      if (!userId || isDemo) return;
      const cache: Cache = { items: nextItems, nextToken: token, savedAt: Date.now() };
      setSavedAt(cache.savedAt);
      AsyncStorage.setItem(cacheKey(userId), JSON.stringify(cache)).catch(() => {});
    },
    [userId, isDemo],
  );

  /** Fetches pages until `shouldContinue` says stop. Returns false if a request failed. */
  const fetchPages = useCallback(
    async (mode: Busy, fromStart: boolean, maxPages: number): Promise<boolean> => {
      if (!userId || isDemo || busyRef.current) return true;
      busyRef.current = true;
      setBusy(mode);
      setError(null);
      try {
        let current = fromStart ? [] : itemsRef.current;
        let token = fromStart ? undefined : nextTokenRef.current;
        for (let page = 0; page < maxPages; page++) {
          if (page > 0 && !token) break;
          const result = await withToken((accessToken) =>
            fetchBookmarksPage(accessToken, userId, token),
          );
          current = appendUnique(current, result.bookmarks);
          token = result.nextToken;
          commit(current, token);
          if (!token) break;
        }
        return true;
      } catch (e) {
        setError(formatError(e));
        return false;
      } finally {
        busyRef.current = false;
        setBusy('idle');
      }
    },
    [userId, isDemo, withToken, commit],
  );

  // First load: show the cached copy right away, otherwise fetch page one.
  useEffect(() => {
    if (!userId) return;
    setSeed(null);
    if (isDemo) {
      itemsRef.current = DEMO_BOOKMARKS;
      nextTokenRef.current = undefined;
      setItems(DEMO_BOOKMARKS);
      setNextToken(undefined);
      setBusy('idle');
      return;
    }
    let cancelled = false;
    (async () => {
      let cache: Cache | null = null;
      try {
        const raw = await AsyncStorage.getItem(cacheKey(userId));
        cache = raw ? (JSON.parse(raw) as Cache) : null;
      } catch {
        cache = null;
      }
      if (cancelled) return;
      if (cache && cache.items.length > 0) {
        itemsRef.current = cache.items;
        nextTokenRef.current = cache.nextToken;
        setItems(cache.items);
        setNextToken(cache.nextToken);
        setSavedAt(cache.savedAt);
        setBusy('idle');
      } else {
        await fetchPages('initial', true, 1);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isDemo, fetchPages]);

  const refresh = useCallback(async () => {
    if (isDemo) return;
    const ok = await fetchPages('refreshing', true, 1);
    // A fresh first page invalidates the old shuffled order.
    if (ok) setSeed((s) => (s === null ? null : newSeed()));
  }, [fetchPages, isDemo]);

  const loadMore = useCallback(() => {
    // In shuffle mode everything reachable is already loaded up front.
    if (seed !== null || !nextTokenRef.current) return;
    void fetchPages('more', false, 1);
  }, [fetchPages, seed]);

  /**
   * Turning shuffle on first loads every remaining page, so the random order
   * covers all bookmarks and not only the ones scrolled past so far.
   */
  const toggleShuffle = useCallback(async () => {
    if (seed !== null) {
      setSeed(null);
      return;
    }
    if (nextTokenRef.current) await fetchPages('all', false, MAX_BOOKMARK_PAGES);
    setSeed(newSeed());
  }, [fetchPages, seed]);

  const reshuffle = useCallback(() => setSeed(newSeed()), []);

  const clearCache = useCallback(async () => {
    if (userId) await AsyncStorage.removeItem(cacheKey(userId)).catch(() => {});
  }, [userId]);

  const displayed = useMemo(() => (seed === null ? items : shuffle(items, seed)), [items, seed]);

  return {
    bookmarks: displayed,
    total: items.length,
    hasMore: Boolean(nextToken),
    busy,
    error,
    savedAt,
    isShuffled: seed !== null,
    shuffleSeed: seed,
    refresh,
    loadMore,
    toggleShuffle,
    reshuffle,
    clearCache,
  };
}
