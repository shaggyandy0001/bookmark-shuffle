/** Domain types and the pure mapping from X API responses. No runtime imports. */

export type Author = {
  id: string;
  name: string;
  username: string;
  profileImageUrl?: string;
  verified?: boolean;
};

export type Media = {
  key: string;
  type: 'photo' | 'video' | 'animated_gif' | string;
  url?: string;
  width?: number;
  height?: number;
};

export type Bookmark = {
  id: string;
  text: string;
  createdAt?: string;
  author?: Author;
  media: Media[];
  metrics?: { likes: number; reposts: number; replies: number };
  url: string;
};

export type BookmarksPage = {
  bookmarks: Bookmark[];
  nextToken?: string;
};

export type RawUser = {
  id: string;
  name: string;
  username: string;
  profile_image_url?: string;
  verified?: boolean;
};

type RawTweet = {
  id: string;
  text: string;
  created_at?: string;
  author_id?: string;
  note_tweet?: { text?: string };
  attachments?: { media_keys?: string[] };
  public_metrics?: { like_count: number; retweet_count: number; reply_count: number };
};

type RawMedia = {
  media_key: string;
  type: string;
  url?: string;
  preview_image_url?: string;
  width?: number;
  height?: number;
};

export type RawBookmarksResponse = {
  data?: RawTweet[];
  includes?: { users?: RawUser[]; media?: RawMedia[] };
  meta?: { next_token?: string; result_count?: number };
};

/** Joins the API's `includes` (authors, media) onto each post. */
export function normalizeBookmarks(json: RawBookmarksResponse): BookmarksPage {
  const users = new Map((json.includes?.users ?? []).map((u) => [u.id, u]));
  const media = new Map((json.includes?.media ?? []).map((m) => [m.media_key, m]));

  const bookmarks = (json.data ?? []).map((t): Bookmark => {
    const u = t.author_id ? users.get(t.author_id) : undefined;
    return {
      id: t.id,
      text: decodeEntities(t.note_tweet?.text ?? t.text),
      createdAt: t.created_at,
      author: u && {
        id: u.id,
        name: u.name,
        username: u.username,
        profileImageUrl: u.profile_image_url,
        verified: u.verified,
      },
      media: (t.attachments?.media_keys ?? []).flatMap((key) => {
        const m = media.get(key);
        return m
          ? [{ key, type: m.type, url: m.url ?? m.preview_image_url, width: m.width, height: m.height }]
          : [];
      }),
      metrics: t.public_metrics && {
        likes: t.public_metrics.like_count,
        reposts: t.public_metrics.retweet_count,
        replies: t.public_metrics.reply_count,
      },
      url: `https://x.com/${u?.username ?? 'i'}/status/${t.id}`,
    };
  });

  return { bookmarks, nextToken: json.meta?.next_token };
}

/** The API returns post text with a few HTML entities escaped. */
function decodeEntities(text: string): string {
  return text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
