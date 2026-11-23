import assert from 'node:assert/strict';
import { test } from 'node:test';

import { normalizeBookmarks } from './normalize.ts';

test('joins authors and media onto posts', () => {
  const page = normalizeBookmarks({
    data: [
      {
        id: '1',
        text: 'short &amp; sweet',
        author_id: 'u1',
        attachments: { media_keys: ['m1', 'missing'] },
        public_metrics: { like_count: 3, retweet_count: 2, reply_count: 1 },
      },
      { id: '2', text: 'truncated', note_tweet: { text: 'the full long post' } },
    ],
    includes: {
      users: [{ id: 'u1', name: 'Ada', username: 'ada' }],
      media: [{ media_key: 'm1', type: 'video', preview_image_url: 'https://img/p.jpg' }],
    },
    meta: { next_token: 'abc' },
  });

  assert.equal(page.nextToken, 'abc');
  assert.equal(page.bookmarks[0].text, 'short & sweet');
  assert.equal(page.bookmarks[0].author?.username, 'ada');
  assert.equal(page.bookmarks[0].url, 'https://x.com/ada/status/1');
  assert.deepEqual(page.bookmarks[0].media, [
    { key: 'm1', type: 'video', url: 'https://img/p.jpg', width: undefined, height: undefined },
  ]);
  assert.deepEqual(page.bookmarks[0].metrics, { likes: 3, reposts: 2, replies: 1 });
  assert.equal(page.bookmarks[1].text, 'the full long post');
  assert.equal(page.bookmarks[1].url, 'https://x.com/i/status/2');
});

test('handles an empty response', () => {
  assert.deepEqual(normalizeBookmarks({ meta: { result_count: 0 } }), {
    bookmarks: [],
    nextToken: undefined,
  });
});
