import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(dir, '..', 'src', 'data.json');
const reportPath = path.join(dir, 'link-report.json');
const topics = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const deadHE = new Set(report.issues.filter((x) => x.status === 'dead' && x.pf === 'E').map((x) => `E:${x.slug}`));
const existing = new Set();

// 1. Remove dead HackerEarth links & fix HackerRank max-min -> angry-children
let removed = 0;
let fixed = 0;
for (const t of topics) {
  t.p = t.p.filter((p) => {
    const k = `${p[0]}:${p[1]}`;
    if (deadHE.has(k)) { removed += 1; return false; }
    if (k === 'R:max-min') { p[1] = 'angry-children'; fixed += 1; }
    existing.add(`${p[0]}:${p[1]}`);
    return true;
  });
}
console.log(`Removed ${removed} dead HackerEarth links, fixed ${fixed} HackerRank slug.`);

// 2. Refresh Codeforces difficulty from official problemset.problems ratings
const cfRes = await fetch('https://codeforces.com/api/problemset.problems');
const cfJson = await cfRes.json();
const cfMap = new Map();
for (const p of cfJson.result.problems) cfMap.set(`${p.contestId}${p.index}`, p);

let cfUpdated = 0;
for (const t of topics) {
  for (const p of t.p) {
    if (p[0] !== 'F') continue;
    const found = cfMap.get(p[1]);
    if (found && typeof found.rating === 'number') {
      const lvl = found.rating <= 1200 ? 0 : found.rating <= 1700 ? 1 : 2;
      if (p[3] !== lvl) { p[3] = lvl; cfUpdated += 1; }
    }
  }
}
console.log(`Refreshed ${cfUpdated} Codeforces problem difficulties from official ratings.`);

// 3. Grow Binary Search Trees up to ~70 using LeetCode BST + Codeforces trees/binary search
const bst = topics.find((t) => t.n === 'Binary Search Trees');
const lcQ = `query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
  problemsetQuestionList: questionList(categorySlug: $categorySlug, limit: $limit, skip: $skip, filters: $filters) {
    questions: data { titleSlug isPaidOnly difficulty title }
  }
}`;
const lcBstRes = await fetch('https://leetcode.com/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com', 'User-Agent': UA },
  body: JSON.stringify({ query: lcQ, variables: { categorySlug: '', skip: 0, limit: 100, filters: { tags: ['binary-search-tree'] } } }),
});
const lcBst = (await lcBstRes.json()).data.problemsetQuestionList.questions.filter((x) => !x.isPaidOnly);
const lcLvl = { Easy: 0, Medium: 1, Hard: 2 };
let bstAdded = 0;
for (const q of lcBst) {
  if (bst.p.length >= 70) break;
  const k = `L:${q.titleSlug}`;
  if (existing.has(k)) continue;
  bst.p.push(['L', q.titleSlug, q.title, lcLvl[q.difficulty] ?? 1]);
  existing.add(k);
  bstAdded += 1;
}
// Fill remaining up to 70 with Codeforces problems tagged 'trees' + 'binary search' or 'data structures' + 'trees'
for (const p of cfJson.result.problems) {
  if (bst.p.length >= 70) break;
  if (!p.rating || !p.tags?.includes('trees')) continue;
  if (!p.tags.includes('binary search') && !p.tags.includes('data structures')) continue;
  const slug = `${p.contestId}${p.index}`;
  const k = `F:${slug}`;
  if (existing.has(k)) continue;
  const lvl = p.rating <= 1200 ? 0 : p.rating <= 1700 ? 1 : 2;
  bst.p.push(['F', slug, p.name, lvl]);
  existing.add(k);
  bstAdded += 1;
}
console.log(`Added ${bstAdded} problems to Binary Search Trees (now ${bst.p.length}).`);

// 4. Grow CodeChef coverage across topics from official CodeChef list API
const ccTagToTopic = [
  ['math', 'Basics & Math'],
  ['sorting', 'Sorting'],
  ['arrays', 'Arrays'],
  ['hashing', 'Prefix Sum & Hashing'],
  ['binary-search', 'Binary Search'],
  ['strings', 'Strings'],
  ['recursion', 'Recursion & Backtracking'],
  ['bit-manipulation', 'Bit Manipulation'],
  ['stacks', 'Stack & Queue'],
  ['two-pointers', 'Sliding Window & Two Pointers'],
  ['greedy', 'Greedy'],
  ['trees', 'Binary Trees'],
  ['graphs', 'Graphs'],
  ['dynamic-programming', 'Dynamic Programming'],
  ['segment-tree', 'Segment Tree & Fenwick'],
];

let ccAdded = 0;
for (const [tag, topicName] of ccTagToTopic) {
  const topic = topics.find((t) => t.n === topicName);
  if (!topic) continue;
  const r = await fetch(`https://www.codechef.com/api/list/problems?limit=15&page=0&tags=${encodeURIComponent(tag)}`, {
    headers: { 'User-Agent': UA },
  });
  if (!r.ok) continue;
  const j = await r.json();
  let addedForTopic = 0;
  for (const item of j.data || []) {
    if (addedForTopic >= 4 || topic.p.length >= 72) break;
    const code = item.code;
    if (!code || existing.has(`C:${code}`)) continue;
    // Verify URL returns 200
    const check = await fetch(`https://www.codechef.com/problems/${encodeURIComponent(code)}`, { headers: { 'User-Agent': UA } });
    if (!check.ok) continue;
    const rating = Number(item.difficulty_rating);
    const lvl = rating > 0 ? (rating <= 1300 ? 0 : rating <= 1700 ? 1 : 2) : 1;
    topic.p.push(['C', code, (item.name || code).trim(), lvl]);
    existing.add(`C:${code}`);
    ccAdded += 1;
    addedForTopic += 1;
    await sleep(150);
  }
}
console.log(`Added ${ccAdded} verified CodeChef problems across topics.`);

fs.writeFileSync(dataPath, JSON.stringify(topics));
console.log('Saved updated src/data.json. Total problems:', topics.reduce((a, t) => a + t.p.length, 0));
