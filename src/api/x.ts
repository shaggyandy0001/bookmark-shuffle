import { BOOKMARKS_PAGE_SIZE, X_API_BASE } from '../config';
import { normalizeBookmarks } from './normalize';
import type { BookmarksPage, RawBookmarksResponse, RawUser } from './normalize';

export type { Author, Bookmark, BookmarksPage, Media } from './normalize';

export type XUser = { id: string; name: string; username: string; profileImageUrl?: string };

export class XApiError extends Error {
  status: number;
  /** Epoch milliseconds when the rate limit window resets, for 429 responses. */
  resetAt?: number;

  constructor(message: string, status: number, resetAt?: number) {
    super(message);
    this.name = 'XApiError';
    this.status = status;
    this.resetAt = resetAt;
  }
}

async function xGet<T>(path: string, accessToken: string): Promise<T> {
  const res = await fetch(`${X_API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.ok) return (await res.json()) as T;

  let detail = '';
  try {
    const body = await res.json();
    detail = body?.detail ?? body?.title ?? body?.errors?.[0]?.message ?? '';
  } catch {
    // Non-JSON error body. The status code is enough.
  }
  const reset = Number(res.headers.get('x-rate-limit-reset'));
  throw new XApiError(describeError(res.status, detail), res.status, reset ? reset * 1000 : undefined);
}

function describeError(status: number, detail: string): string {
  switch (status) {
    case 401:
      return 'Your X session expired. Please sign in again.';
    case 402:
    case 403:
      return (
        'X refused access to bookmarks. The developer app behind this client ID needs a paid ' +
        `X API plan or credits that include the bookmarks endpoint.${detail ? ` (${detail})` : ''}`
      );
    case 429:
      return 'X rate limit reached for bookmarks.';
    default:
      return `X API error ${status}${detail ? `: ${detail}` : ''}`;
  }
}

export async function getMe(accessToken: string): Promise<XUser> {
  const json = await xGet<{ data: RawUser }>('/users/me?user.fields=profile_image_url', accessToken);
  return {
    id: json.data.id,
    name: json.data.name,
    username: json.data.username,
    profileImageUrl: json.data.profile_image_url,
  };
}

export async function fetchBookmarksPage(
  accessToken: string,
  userId: string,
  paginationToken?: string,
): Promise<BookmarksPage> {
  const params = new URLSearchParams({
    max_results: String(BOOKMARKS_PAGE_SIZE),
    'tweet.fields': 'created_at,public_metrics,attachments,note_tweet',
    expansions: 'author_id,attachments.media_keys',
    'user.fields': 'name,username,profile_image_url,verified',
    'media.fields': 'url,preview_image_url,type,width,height',
  });
  if (paginationToken) params.set('pagination_token', paginationToken);

  const json = await xGet<RawBookmarksResponse>(
    `/users/${userId}/bookmarks?${params.toString()}`,
    accessToken,
  );
  return normalizeBookmarks(json);
}
