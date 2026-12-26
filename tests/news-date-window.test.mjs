import test from 'node:test';
import assert from 'node:assert/strict';
import { newsByDate } from '../src/lib/news/dateWindow.ts';
import { INITIAL_OSINT_FEED, demoNewsSnapshotAt } from '../src/seed-data.ts';
import { filterAndRankFeedItems } from '../src/lib/news/qualityRanking.ts';

test('rolling publication window excludes missing, future and stale dates, with quality breaking ties', () => {
  const now = Date.parse('2026-12-27T00:00:00Z');
  const rows = ['2026-11-27', '2026-11-26', '', '2026-12-28', '2026-12-26', '2026-12-26', '2026-12']
    .map((publishedAt, i) => ({ publishedAt, importanceScore: i }));
  assert.deepEqual(newsByDate(rows, 30, now).map(r => r.importanceScore), [5,4,0]);
  assert.deepEqual(newsByDate(rows, 1, now).map(r => r.importanceScore), [5,4]);
});
test('demo has real dated links and bundled translations, without shifting old dates forward', () => {
  const now = new Date(demoNewsSnapshotAt);
  const {items} = filterAndRankFeedItems(INITIAL_OSINT_FEED, {now});
  const visible = newsByDate(items, 30, now.getTime());
  assert.equal(visible.length, 7);
  assert.ok(visible.every(item => item.translationZh && item.url.startsWith('https://')));
  assert.equal(newsByDate(items, 30, now.getTime() + 31 * 86400000).length, 0);
});
