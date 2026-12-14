import { stamp } from './dates';

// bank: Map of problem key -> { p: [platform, id, title, level], topic }
export function summarize(data, bank, platforms, now = Date.now()) {
  const sync = data.sync || {};
  const ticked = Object.entries(data.done).filter(([k]) => bank.has(k)).map(([k, at]) => ({ ...bank.get(k), at }));
  const per = {}; const calendar = {}; const active = { ...data.days }; const covered = {};
  for (const id of platforms) {
    const mine = ticked.filter((x) => x.p[0] === id);
    const s = sync[id];
    const topics = {};
    for (const x of mine) topics[x.topic] = (topics[x.topic] || 0) + 1;
    // The platform's own figure wins when it is higher, so ticks are never counted twice.
    per[id] = { total: Math.max(mine.length, s ? s.total : 0), inApp: mine.length, topics: s && Object.keys(s.topics).length ? s.topics : topics, linked: !!s };
    const hasCalendar = s && Object.keys(s.calendar).length > 0;
    if (hasCalendar) for (const [d, n] of Object.entries(s.calendar)) calendar[d] = (calendar[d] || 0) + n;
    for (const x of mine) {
      const d = stamp(x.at);
      active[d] = 1;
      if (!hasCalendar) calendar[d] = (calendar[d] || 0) + 1;
    }
    if (s) Object.assign(active, s.solvedDays);
  }
  for (const x of ticked) covered[x.topic] = (covered[x.topic] || 0) + 1;
  return {
    total: Object.values(per).reduce((a, b) => a + b.total, 0),
    levels: [0, 1, 2].map((l) => ticked.filter((x) => x.p[3] === l).length),
    per, calendar, covered, active, ...streaks(active, now),
  };
}

export function streaks(active, now = Date.now()) {
  const d = new Date(now); let current = 0;
  const today = !!active[stamp(d)];
  if (!today) d.setDate(d.getDate() - 1);
  while (active[stamp(d)]) { current += 1; d.setDate(d.getDate() - 1); }
  let longest = 0; let run = 0; let prev = null;
  for (const day of Object.keys(active).sort()) {
    const t = Date.parse(`${day}T12:00:00Z`);
    run = prev !== null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run); prev = t;
  }
  return { current, longest, today };
}

export function getWeakTopics(topics, done = {}, limitTopics = 3, limitQuestions = 5) {
  const ranked = topics
    .map((t) => {
      const unsolved = t.p.filter((p) => !done[`${p[0]}:${p[1]}`]);
      const solvedCount = t.p.length - unsolved.length;
      const ratio = t.p.length ? solvedCount / t.p.length : 1;
      return { name: t.n, solvedCount, total: t.p.length, ratio, unsolved };
    })
    .filter((t) => t.unsolved.length > 0)
    .sort((a, b) => a.ratio - b.ratio || b.unsolved.length - a.unsolved.length);

  const weakTopics = ranked.slice(0, limitTopics);
  const suggestions = [];
  const seen = new Set();
  for (const wt of weakTopics) {
    const sorted = [...wt.unsolved].sort((a, b) => a[3] - b[3]);
    for (const p of sorted) {
      if (suggestions.length >= limitQuestions) break;
      const k = `${p[0]}:${p[1]}`;
      if (seen.has(k)) continue;
      seen.add(k);
      suggestions.push({ p, topic: wt.name });
    }
    if (suggestions.length >= limitQuestions) break;
  }
  return { weakTopics, suggestions };
}
