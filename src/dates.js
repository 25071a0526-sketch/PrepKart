export const stamp = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const lastDays = (n, now = Date.now()) => [...Array(n)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - (n - 1 - i)); return stamp(d); });
export function nextReminderDate(hour = 20, minute = 0, solvedToday = false, now = Date.now()) {
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  if (solvedToday || target.getTime() <= now) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}
