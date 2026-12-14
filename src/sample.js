// Made-up figures, shown only in the browser preview, where platforms cannot be reached.
import { lastDays } from './dates';

export function sampleSync() {
  const calendar = {}; const solvedDays = {};
  lastDays(119).forEach((d, i) => { const n = (i * 7 + 3) % 11 > 6 ? 0 : (i * 5) % 4 + 1; if (n || i > 110) { calendar[d] = n || 1; solvedDays[d] = 1; } });
  const make = (total, topics, extra) => ({ total, topics, calendar: {}, solved: [], solvedDays: {}, username: 'sample', syncedAt: Date.now(), ...extra });
  return {
    L: make(212, { Array: 96, 'Hash Table': 41, 'Dynamic Programming': 28, 'Two Pointers': 25, 'Binary Search': 19, Tree: 17 }, { calendar, solvedDays, levels: [101, 92, 19] }),
    F: make(64, { implementation: 31, math: 22, greedy: 18, dp: 7, graphs: 4 }),
    C: make(23, {}),
  };
}
