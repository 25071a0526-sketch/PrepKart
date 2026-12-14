export const stamp = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const lastDays = (n, now = Date.now()) => [...Array(n)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - (n - 1 - i)); return stamp(d); });
