import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(dir, '..', 'src', 'data.json');
const reportPath = path.join(dir, 'link-report.json');
const topics = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function fetchCodeforcesMap() {
  const r = await fetch('https://codeforces.com/api/problemset.problems');
  if (!r.ok) throw new Error(`Codeforces API ${r.status}`);
  const j = await r.json();
  if (j.status !== 'OK') throw new Error('Codeforces API non-OK');
  const map = new Map();
  for (const p of j.result.problems) {
    map.set(`${p.contestId}${p.index}`, p);
  }
  return map;
}

async function fetchLeetCodeMap() {
  const q = `query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(categorySlug: $categorySlug, limit: $limit, skip: $skip, filters: $filters) {
      total: totalNum
      questions: data { titleSlug isPaidOnly difficulty title }
    }
  }`;
  const map = new Map();
  let skip = 0;
  const limit = 100;
  let total = Infinity;
  while (skip < total) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com', 'User-Agent': UA },
      body: JSON.stringify({ query: q, variables: { categorySlug: '', skip, limit, filters: {} } }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`LeetCode GraphQL ${r.status}`);
    const j = await r.json();
    const list = j.data?.problemsetQuestionList;
    if (!list || !list.questions?.length) break;
    total = list.total;
    for (const item of list.questions) map.set(item.titleSlug, item);
    skip += list.questions.length;
    if (skip % 1000 === 0 || skip >= total) console.log(`  LeetCode: ${map.size}/${total}`);
    if (skip < total) await sleep(150);
  }
  return map;
}

async function checkUrl(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': UA }, signal: ctrl.signal });
    clearTimeout(timer);
    if (r.status === 404 || r.status === 410) return { status: 'dead', code: r.status };
    if (r.status === 403 || r.status === 429 || r.status === 503) return { status: 'unknown', code: r.status, reason: 'bot-block-or-rate-limit' };
    if (r.ok) return { status: 'ok', code: r.status };
    return { status: 'unknown', code: r.status };
  } catch (e) {
    clearTimeout(timer);
    return { status: 'unknown', reason: e.name === 'AbortError' ? 'timeout' : e.message };
  }
}

async function checkCodeChef(slug) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://www.codechef.com/api/contests/PRACTICE/problems/${encodeURIComponent(slug)}`, {
      headers: { 'User-Agent': UA },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (r.ok) {
      const j = await r.json();
      if (j.status === 'success') return { status: 'ok', code: 200 };
    }
    return checkUrl(`https://www.codechef.com/problems/${encodeURIComponent(slug)}`);
  } catch (e) {
    clearTimeout(timer);
    return { status: 'unknown', reason: e.message };
  }
}

async function main() {
  console.log('Fetching Codeforces official problemset...');
  const cfMap = await fetchCodeforcesMap();
  console.log(`Codeforces problems loaded: ${cfMap.size}`);

  console.log('Fetching LeetCode problemset...');
  const lcMap = await fetchLeetCodeMap();
  console.log(`LeetCode problems loaded: ${lcMap.size}`);

  const summary = { ok: 0, dead: 0, premium: 0, unknown: 0, total: 0 };
  const issues = [];

  for (const topic of topics) {
    for (const p of topic.p) {
      const [pf, slug, title, level] = p;
      summary.total += 1;
      let res;
      if (pf === 'F') {
        const found = cfMap.get(slug);
        res = found ? { status: 'ok', rating: found.rating } : { status: 'dead', reason: 'not-in-problemset' };
      } else if (pf === 'L') {
        const found = lcMap.get(slug);
        if (!found) res = { status: 'dead', reason: 'not-in-leetcode' };
        else if (found.isPaidOnly) res = { status: 'premium', reason: 'paid-only' };
        else res = { status: 'ok' };
      } else if (pf === 'C') {
        res = await checkCodeChef(slug);
        await sleep(200);
      } else if (pf === 'R') {
        res = await checkUrl(`https://www.hackerrank.com/challenges/${slug}/problem`);
        await sleep(200);
      } else if (pf === 'E') {
        res = await checkUrl(`https://www.hackerearth.com/practice/${slug}/`);
        await sleep(200);
      }

      summary[res.status] = (summary[res.status] || 0) + 1;
      if (res.status !== 'ok') {
        issues.push({ topic: topic.n, pf, slug, title, level, ...res });
      }
    }
  }

  const report = { checkedAt: new Date().toISOString(), summary, issues };
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log('Link check complete:', summary);
  if (process.argv.includes('--strict') && (summary.dead > 0 || summary.premium > 0)) {
    process.exitCode = 1;
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
