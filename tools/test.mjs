import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCodeforces, parseLeetCode, parseHackerRank, parseCodeChef, isAdapterEnabled, shouldAutoSync, syncPlatform, fetchWithRetry, SYNC_INTERVAL_MS } from '../src/sync.js';
import { getWeakTopics, summarize, streaks } from '../src/stats.js';
import { lastDays, nextReminderDate, stamp } from '../src/dates.js';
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

// Midnight & multi-day streak tests
const beforeMidnight = new Date(2026, 2, 8, 23, 59, 59).getTime(); // March 8 (US DST day)
const afterMidnight = new Date(2026, 2, 9, 0, 0, 1).getTime();
assert.equal(stamp(beforeMidnight), '2026-03-08');
assert.equal(stamp(afterMidnight), '2026-03-09');
assert.deepEqual(
  streaks({ '2026-03-07': 1, '2026-03-08': 1 }, afterMidnight),
  { current: 2, longest: 2, today: false },
);
assert.deepEqual(
  streaks({ '2026-03-07': 1, '2026-03-08': 1, '2026-03-09': 1 }, afterMidnight),
  { current: 3, longest: 3, today: true },
);
assert.equal(lastDays(3, afterMidnight).length, 3);
assert.equal(lastDays(3, afterMidnight)[2], '2026-03-09');

// Weak topics & 5 suggested questions
const sampleTopics = [
  { n: 'Arrays', p: [['L', 'a1', 'A1', 0], ['L', 'a2', 'A2', 1]] },
  { n: 'Trees', p: [['L', 't1', 'T1', 2], ['L', 't2', 'T2', 0], ['L', 't3', 'T3', 1]] },
  { n: 'Graphs', p: [['L', 'g1', 'G1', 1], ['L', 'g2', 'G2', 0], ['L', 'g3', 'G3', 2]] },
];
const wt = getWeakTopics(sampleTopics, { 'L:a1': 1, 'L:a2': 1 }, 2, 5);
assert.equal(wt.weakTopics.length, 2);
assert.equal(wt.suggestions.length, 5);
assert.equal(wt.suggestions[0].p[3], 0); // Easy prioritized first

// Daily reminder scheduling: only fires today if unsolved and time hasn't passed
const morning = new Date(2026, 11, 14, 9, 0, 0).getTime();
const night = new Date(2026, 11, 14, 21, 0, 0).getTime();
assert.equal(stamp(nextReminderDate(20, 0, false, morning)), '2026-12-14');
assert.equal(stamp(nextReminderDate(20, 0, true, morning)), '2026-12-15');
assert.equal(stamp(nextReminderDate(20, 0, false, night)), '2026-12-15');

// fetchWithRetry retries on 500 and succeeds
let calls = 0;
const okResp = await fetchWithRetry('https://example.test', {}, {
  backoffMs: 1,
  retries: 2,
  fetchImpl: async () => {
    calls += 1;
    return calls === 1 ? { ok: false, status: 500 } : { ok: true, status: 200, json: async () => ({ ok: true }) };
  },
});
assert.equal(calls, 2);
assert.equal(okResp.status, 200);

console.log('all tests passed');
