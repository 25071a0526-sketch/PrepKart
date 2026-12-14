// Reads public profile data by username. No passwords or cookies.
// Only Codeforces is an official API. The others are unofficial and can change at any time.
import { stamp } from './dates';

export const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

export const ADAPTER_INFO = {
  F: { official: true, risk: 'low', note: 'Official public API' },
  L: { official: false, risk: 'high', note: 'Unofficial GraphQL (ToS restricts scraping)' },
  R: { official: false, risk: 'high', note: 'Unofficial REST (bot protection / ToS)' },
  C: { official: false, risk: 'high', note: 'Public HTML page (fragile / ToS)' },
  E: { official: false, risk: 'none', note: 'No permitted public API; counted from ticks' },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchWithRetry(url, options = {}, { timeoutMs = 10000, retries = 2, backoffMs = 600, fetchImpl = fetch } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const r = await fetchImpl(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (r.status === 404) throw new Error('Username not found.');
      if (r.status === 429 || r.status >= 500) {
        lastErr = new Error(`The platform answered with error ${r.status}. Try again later.`);
        if (attempt < retries) { await sleep(backoffMs * 2 ** attempt); continue; }
        throw lastErr;
      }
      if (!r.ok) throw new Error(`The platform answered with error ${r.status}. Try again later.`);
      return r;
    } catch (e) {
      clearTimeout(timer);
      lastErr = e.name === 'AbortError' ? new Error('Request timed out. Try again.') : e;
      if (e.message === 'Username not found.' || e.message?.startsWith('The platform answered with error 4')) throw e;
      if (attempt < retries) { await sleep(backoffMs * 2 ** attempt); continue; }
      throw lastErr;
    }
  }
  throw lastErr;
}

async function json(url, options) {
  const r = await fetchWithRetry(url, options);
  return r.json();
}
const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

export function parseCodeforces(body) {
  if (!body || body.status !== 'OK') throw new Error((body && body.comment) || 'Codeforces did not return data.');
  const calendar = {}; const topics = {}; const first = new Map(); const solvedDays = {};
  const list = body.result || [];
  for (const s of list) {
    const day = stamp(s.creationTimeSeconds * 1000);
    bump(calendar, day);
    if (s.verdict !== 'OK' || !s.problem || !s.problem.contestId || !s.problem.index) continue;
    solvedDays[day] = 1;
    const id = `${s.problem.contestId}${s.problem.index}`;
    const at = s.creationTimeSeconds * 1000;
    if (!first.has(id)) { for (const t of s.problem.tags || []) bump(topics, t); }
    if (!first.has(id) || at < first.get(id)) first.set(id, at);
  }
  return { total: first.size, submissions: list.length, topics, calendar, solvedDays, solved: [...first].map(([id, at]) => ({ key: `F:${id}`, at })) };
}

const LEETCODE_QUERY = `query profile($username: String!) {
  matchedUser(username: $username) {
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    tagProblemCounts {
      advanced { tagName problemsSolved }
      intermediate { tagName problemsSolved }
      fundamental { tagName problemsSolved }
    }
    userCalendar { submissionCalendar }
  }
  recentAcSubmissionList(username: $username, limit: 20) { titleSlug timestamp }
}`;

export function parseLeetCode(body) {
  const user = body && body.data && body.data.matchedUser;
  if (!user) throw new Error('LeetCode username not found.');
  const acList = (user.submitStatsGlobal && user.submitStatsGlobal.acSubmissionNum) || [];
  const by = Object.fromEntries(acList.map((x) => [x.difficulty, x.count]));
  const topics = {};
  for (const group of Object.values(user.tagProblemCounts || {})) {
    for (const t of group || []) if (t.problemsSolved) topics[t.tagName] = t.problemsSolved;
  }
  const calendar = {};
  const rawCal = (user.userCalendar && user.userCalendar.submissionCalendar) || '{}';
  // LeetCode keys each day by midnight UTC, so read the date in UTC.
  for (const [sec, n] of Object.entries(JSON.parse(rawCal))) bump(calendar, new Date(sec * 1000).toISOString().slice(0, 10), n);
  const solved = ((body.data && body.data.recentAcSubmissionList) || []).map((x) => ({ key: `L:${x.titleSlug}`, at: Number(x.timestamp) * 1000 }));
  const solvedDays = Object.fromEntries(solved.map((x) => [stamp(x.at), 1]));
  return { total: by.All || 0, levels: [by.Easy || 0, by.Medium || 0, by.Hard || 0], topics, calendar, solved, solvedDays };
}

export function parseHackerRank(history, recent) {
  const calendar = {};
  for (const [day, n] of Object.entries(history || {})) calendar[day] = Number(n);
  const models = (recent && recent.models) || [];
  const solved = models.map((x) => ({ key: `R:${x.ch_slug}`, at: Date.parse(x.created_at) })).filter((x) => x.at);
  const solvedDays = Object.fromEntries(solved.map((x) => [stamp(x.at), 1]));
  return { total: new Set(solved.map((x) => x.key)).size, partial: recent ? recent.last_page === false : false, topics: {}, calendar, solved, solvedDays };
}

export function parseCodeChef(html) {
  const m = String(html || '').match(/Total Problems Solved:\s*([\d,]+)/i);
  if (!m) throw new Error('Could not read this CodeChef profile. Check the username.');
  return { total: Number(m[1].replace(/,/g, '')), topics: {}, calendar: {}, solved: [], solvedDays: {} };
}

const ADAPTERS = {
  F: async (u) => parseCodeforces(await json(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(u)}`)),
  L: async (u) => parseLeetCode(await json('https://leetcode.com/graphql', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query: LEETCODE_QUERY, variables: { username: u } }),
  })),
  R: async (u) => {
    const base = `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(u)}`;
    return parseHackerRank(await json(`${base}/submission_histories`), await json(`${base}/recent_challenges?limit=100`));
  },
  C: async (u) => {
    const r = await fetchWithRetry(`https://www.codechef.com/users/${encodeURIComponent(u)}`);
    return parseCodeChef(await r.text());
  },
};

export const canSync = (platform) => platform in ADAPTERS;
export const isAdapterEnabled = (platform, disabledAdapters = {}) => canSync(platform) && !disabledAdapters[platform];
export const shouldAutoSync = (syncInfo, now = Date.now(), intervalMs = SYNC_INTERVAL_MS) => !syncInfo || !syncInfo.syncedAt || (now - syncInfo.syncedAt >= intervalMs);

export async function syncPlatform(platform, username, disabledAdapters = {}) {
  if (!canSync(platform)) throw new Error('Sync is not available for this platform.');
  if (disabledAdapters[platform]) throw new Error('Sync for this platform is disabled in settings.');
  return { ...(await ADAPTERS[platform](username)), username, syncedAt: Date.now() };
}
