# Bookmark Shuffle

A React Native (Expo + TypeScript) app for reading your X bookmarks. Sign in with X, scroll
through your bookmarks in a feed, and turn on shuffle to see them in a random order.

## Features

- Sign in with X using OAuth 2.0 Authorization Code with PKCE. No client secret is shipped.
- Tokens are kept in the device keychain (`expo-secure-store`) and refreshed automatically.
- Bookmarks feed with infinite scroll (100 per page) and pull to refresh.
- Shuffle mode: loads all remaining pages, then shows every bookmark in a random order.
  "Reshuffle" gives a new order, and turning shuffle off restores the original order.
- Bookmarks are cached on the device, so reopening the app does not spend API requests.
- Demo mode with sample bookmarks, so the feed and shuffle can be tried without API access.

## Run it in Expo Go

```bash
npm install
cp .env.example .env   # then set EXPO_PUBLIC_X_CLIENT_ID
npx expo start
```

Scan the QR code with Expo Go. Without a client ID you can still tap
"Try it with sample bookmarks".

## X developer setup

1. Create a project and app in the [X developer console](https://developer.x.com).
2. Under user authentication settings, enable OAuth 2.0 and choose the app type
   **Native App** (a public client, which is what PKCE without a secret requires).
3. Register the callback URL. The sign-in screen shows the exact value for your setup:
   - Expo Go: `exp://<your-lan-ip>:8081/--/redirect` (changes when your IP changes)
   - Development or production build: `bookmarkshuffle://redirect`
4. Copy the OAuth 2.0 **Client ID** into `.env` as `EXPO_PUBLIC_X_CLIENT_ID` and restart
   the dev server.

The app requests the scopes `tweet.read`, `users.read`, `bookmark.read`, and `offline.access`.

## X API limits that affect bookmarks

Checked in November 2026. X changes these often, so confirm against the
[rate limits](https://docs.x.com/x-api/fundamentals/rate-limits) and
[pricing](https://docs.x.com/x-api/getting-started/pricing) pages before relying on them.

- **Bookmarks are not free.** `GET /2/users/:id/bookmarks` needs a developer app with paid
  access. Third-party trackers report that X now bills pay-per-use with credits (the old
  Basic and Pro subscriptions were retired during 2026) and list bookmarks at about $0.001
  per post returned when you read your own bookmarks with your own app, and about $0.005
  per post otherwise. We could not confirm these prices on X's own pages, and one developer
  forum thread reports bookmarks being billed at the higher rate. Without paid access the
  API returns 403 and the app shows an explanation.
- **Rate limit:** 180 requests per 15 minutes per user, per X's rate limits page. On a 429
  the app shows when the window resets and keeps what is already loaded.
- **Page size:** at most 100 bookmarks per request.
- **Depth:** the API has historically returned only about the 800 most recent bookmarks.
  This is not in X's current docs, so treat it as likely but unconfirmed. Shuffle loads up
  to 10 pages (1,000 posts), set by `MAX_BOOKMARK_PAGES` in `src/config.ts`.
- **Cost of shuffle:** shuffling reads every bookmark once. At the prices above, 800
  bookmarks is roughly $0.80 to $4.00 per full load, which is why results are cached and
  only refetched on pull to refresh.

## Project layout

```
App.tsx                      Root: providers and signed-in / signed-out switch
src/config.ts                Client ID, endpoints, scopes, page limits
src/auth/                    PKCE sign-in, token storage and refresh
src/api/                     X API client and response normalization
src/hooks/useBookmarks.ts    Pagination, cache, and shuffle state
src/lib/shuffle.ts           Seeded Fisher-Yates shuffle
src/screens/, src/components/ UI
```

## Checks

```bash
npm run typecheck
npm test
```
