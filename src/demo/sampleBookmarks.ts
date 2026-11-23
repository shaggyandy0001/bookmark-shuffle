import type { Bookmark } from '../api/normalize';
import type { XUser } from '../api/x';

/** Sample data so the feed and shuffle can be tried without X API access. */
export const DEMO_USER: XUser = { id: 'demo', name: 'Demo mode', username: 'demo' };

const AUTHORS = [
  { name: 'Ada Example', username: 'ada_example' },
  { name: 'Grace Sample', username: 'grace_sample' },
  { name: 'Linus Placeholder', username: 'linus_placeholder' },
  { name: 'Margaret Mock', username: 'margaret_mock' },
];

const TEXTS = [
  'A thread on how to structure a React Native app so it stays easy to change.',
  'Reminder: the best time to write the test was before the bug. The second best time is now.',
  'Ten small habits that made my code reviews faster and kinder.',
  'This chart of compile times over the last decade is worth a look.',
  'Bookmarking this recipe so I can pretend I will cook it this weekend.',
  'A plain-language explanation of PKCE and why mobile apps should use it.',
  'Notes from a talk on designing lists that stay smooth with thousands of rows.',
  'The simplest explanation of the Fisher-Yates shuffle I have seen.',
];

export const DEMO_BOOKMARKS: Bookmark[] = Array.from({ length: 60 }, (_, i) => {
  const author = AUTHORS[i % AUTHORS.length];
  const id = String(1000 + i);
  return {
    id,
    text: `#${i + 1}  ${TEXTS[i % TEXTS.length]}`,
    createdAt: new Date(Date.UTC(2026, 10, 20) - i * 36e5 * 7).toISOString(),
    author: { id: `demo-${i % AUTHORS.length}`, ...author },
    media: [],
    metrics: { likes: (i * 37) % 900, reposts: (i * 11) % 120, replies: (i * 5) % 40 },
    url: `https://x.com/${author.username}/status/${id}`,
  };
});
