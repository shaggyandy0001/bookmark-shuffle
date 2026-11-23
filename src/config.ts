/**
 * App configuration. The client ID comes from an X developer app configured as a
 * "Native App" (public client), so there is no client secret to ship.
 */
export const X_CLIENT_ID = process.env.EXPO_PUBLIC_X_CLIENT_ID ?? '';

export const X_API_BASE = 'https://api.x.com/2';

export const X_DISCOVERY = {
  authorizationEndpoint: 'https://x.com/i/oauth2/authorize',
  tokenEndpoint: 'https://api.x.com/2/oauth2/token',
  revocationEndpoint: 'https://api.x.com/2/oauth2/revoke',
};

/** offline.access gives us a refresh token so the user stays signed in. */
export const X_SCOPES = ['tweet.read', 'users.read', 'bookmark.read', 'offline.access'];

/** The bookmarks endpoint returns at most 100 posts per page. */
export const BOOKMARKS_PAGE_SIZE = 100;

/**
 * Safety cap on pages fetched when loading everything for shuffle. X only
 * serves roughly the 800 most recent bookmarks, so 10 pages covers it.
 */
export const MAX_BOOKMARK_PAGES = 10;
