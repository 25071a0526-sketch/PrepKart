import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCodeforces, parseLeetCode, parseHackerRank, parseCodeChef, isAdapterEnabled, shouldAutoSync, syncPlatform, SYNC_INTERVAL_MS } from '../src/sync.js';
import { summarize, streaks } from '../src/stats.js';
import { stamp } from '../src/dates.js';
import { mergeUserData } from '../src/merge.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const readFixture = (name) => fs.readFileSync(path.join(dir, 'fixtures', name), 'utf8');

const now = new Date(2026, 11, 14, 18).getTime(); const DAY = 864e5; const sec = (t) => Math.floor(t / 1000);
const sub = (i, v, t) => ({ creationTimeSeconds: sec(t), verdict: v, problem: { contestId: 4, index: i, tags: ['math'] } });
const cf = parseCodeforces({ status: 'OK', result: [sub('A', 'OK', now), sub('A', 'OK', now - DAY), sub('B', 'WRONG_ANSWER', now)] });
assert.equal(cf.total, 1); assert.equal(cf.submissions, 3); assert.equal(cf.topics.math, 1); assert.equal(cf.solved[0].at, sec(now - DAY) * 1000);
const lc = parseLeetCode({ data: { matchedUser: { submitStatsGlobal: { acSubmissionNum: [{ difficulty: 'All', count: 5 }, { difficulty: 'Easy', count: 3 }] },
  tagProblemCounts: { fundamental: [{ tagName: 'Array', problemsSolved: 4 }], advanced: [], intermediate: [] },
  userCalendar: { submissionCalendar: JSON.stringify({ [Date.UTC(2026, 11, 13) / 1000]: 6 }) } }, recentAcSubmissionList: [{ titleSlug: 'two-sum', timestamp: String(sec(now)) }] } });
assert.equal(lc.total, 5); assert.equal(lc.calendar['2026-12-13'], 6); assert.equal(lc.solved[0].key, 'L:two-sum');
assert.throws(() => parseLeetCode({ data: { matchedUser: null } }));
assert.equal(parseHackerRank({ '2026-12-14': '2' }, { models: [{ ch_slug: 'staircase', created_at: '2026-12-14T05:00:00Z' }], last_page: true }).total, 1);
assert.equal(parseCodeChef('<h3>Total Problems Solved: 1,042</h3>').total, 1042);

// Real sanitized response fixtures
const cfReal = parseCodeforces(JSON.parse(readFixture('codeforces.json')));
assert.equal(cfReal.submissions, 10);
assert.ok(cfReal.total >= 1);
const lcReal = parseLeetCode(JSON.parse(readFixture('leetcode.json')));
assert.equal(lcReal.total, 253);
assert.equal(lcReal.levels[0], 60);
const hrReal = parseHackerRank(JSON.parse(readFixture('hackerrank_history.json')), JSON.parse(readFixture('hackerrank_recent.json')));
assert.equal(hrReal.total, 5);
assert.equal(hrReal.partial, true);
const ccReal = parseCodeChef(readFixture('codechef.html'));
assert.equal(ccReal.total, 632);

// Adapter toggles and 6-hour auto-sync throttle
assert.equal(isAdapterEnabled('F', {}), true);
assert.equal(isAdapterEnabled('F', { F: true }), false);
assert.equal(isAdapterEnabled('E', {}), false);
assert.equal(shouldAutoSync(undefined, now), true);
assert.equal(shouldAutoSync({ syncedAt: now - SYNC_INTERVAL_MS + 1000 }, now), false);
assert.equal(shouldAutoSync({ syncedAt: now - SYNC_INTERVAL_MS }, now), true);
await assert.rejects(() => syncPlatform('L', 'user', { L: true }), /disabled/);

assert.deepEqual(streaks({ [stamp(now)]: 1, [stamp(now - DAY)]: 1, [stamp(now - 5 * DAY)]: 1 }, now), { current: 2, longest: 2, today: true });
assert.equal(streaks({ [stamp(now - DAY)]: 1 }, now).current, 1);
const bank = new Map([['L:two-sum', { p: ['L', 'two-sum', 'Two Sum', 0], topic: 'Arrays' }], ['E:x', { p: ['E', 'x', 'X', 1], topic: 'Greedy' }]]);
const s = summarize({ done: { 'L:two-sum': now, 'E:x': now }, days: {}, sync: { L: lc } }, bank, ['L', 'F', 'E'], now);
assert.equal(s.total, 6); assert.equal(s.calendar['2026-12-14'], 1); assert.equal(s.calendar['2026-12-13'], 6); assert.equal(s.per.E.topics.Greedy, 1);

// First sign-in merge preserves both local/guest and remote data
const merged = mergeUserData(
  { done: { 'L:a': 100, 'L:b': 200 }, saved: { 'L:a': 100 }, handles: { F: 'local_cf' }, notes: { 'L:a': 'use hashmap' }, lists: { l1: { id: 'l1', name: 'Blind 75', items: ['L:a'] } } },
  { done: { 'L:a': 50, 'L:c': 300 }, saved: { 'L:c': 300 }, handles: { L: 'remote_lc' }, notes: { 'L:c': 'two ptr' }, lists: { l1: { id: 'l1', name: 'Blind 75', items: ['L:c'] } } },
);
assert.equal(merged.done['L:a'], 50);
assert.equal(merged.done['L:b'], 200);
assert.equal(merged.done['L:c'], 300);
assert.equal(merged.handles.F, 'local_cf');
assert.equal(merged.handles.L, 'remote_lc');
assert.equal(merged.notes['L:a'], 'use hashmap');
assert.equal(merged.notes['L:c'], 'two ptr');
assert.deepEqual(merged.lists.l1.items.sort(), ['L:a', 'L:c']);
console.log('all tests passed');
