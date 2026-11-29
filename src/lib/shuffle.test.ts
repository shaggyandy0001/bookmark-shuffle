import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shuffle } from './shuffle.ts';

const items = Array.from({ length: 200 }, (_, i) => i);

test('keeps every item exactly once', () => {
  const out = shuffle(items, 42);
  assert.deepEqual([...out].sort((a, b) => a - b), items);
});

test('does not mutate the input', () => {
  const copy = items.slice();
  shuffle(items, 7);
  assert.deepEqual(items, copy);
});

test('is stable for a seed and differs across seeds', () => {
  assert.deepEqual(shuffle(items, 1), shuffle(items, 1));
  assert.notDeepEqual(shuffle(items, 1), shuffle(items, 2));
  assert.notDeepEqual(shuffle(items, 1), items);
});

test('handles empty and single-item lists', () => {
  assert.deepEqual(shuffle([], 1), []);
  assert.deepEqual(shuffle(['a'], 1), ['a']);
});
