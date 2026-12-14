export const EMPTY_DATA = {
  done: {},
  saved: {},
  days: {},
  handles: {},
  rev: {},
  sync: {},
  disabledAdapters: {},
  notes: {},
  lists: {},
  reminder: { enabled: false, hour: 20, minute: 0 },
};

function mergeTimestampMap(a = {}, b = {}, pick = Math.min) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (!v) continue;
    out[k] = out[k] ? pick(out[k], v) : v;
  }
  return out;
}

export function mergeUserData(localData = {}, remoteData = {}) {
  const a = { ...EMPTY_DATA, ...localData };
  const b = { ...EMPTY_DATA, ...remoteData };

  const done = mergeTimestampMap(a.done, b.done, Math.min);
  const saved = mergeTimestampMap(a.saved, b.saved, Math.min);
  const rev = mergeTimestampMap(a.rev, b.rev, Math.max);
  const days = { ...b.days, ...a.days };

  const handles = { ...b.handles };
  for (const [k, v] of Object.entries(a.handles || {})) {
    if (v) handles[k] = v;
  }

  const disabledAdapters = { ...b.disabledAdapters, ...a.disabledAdapters };

  const sync = { ...b.sync };
  for (const [k, v] of Object.entries(a.sync || {})) {
    if (!v) continue;
    if (!sync[k] || (v.syncedAt || 0) >= (sync[k].syncedAt || 0)) sync[k] = v;
  }

  const notes = { ...b.notes };
  for (const [k, v] of Object.entries(a.notes || {})) {
    if (v && v.trim()) notes[k] = v;
  }

  const lists = { ...b.lists };
  for (const [id, list] of Object.entries(a.lists || {})) {
    if (!list) continue;
    if (!lists[id]) {
      lists[id] = list;
    } else {
      const items = Array.from(new Set([...(lists[id].items || []), ...(list.items || [])]));
      lists[id] = { ...lists[id], ...list, items };
    }
  }

  const reminder = a.reminder?.enabled ? a.reminder : (b.reminder || EMPTY_DATA.reminder);

  return {
    done,
    saved,
    days,
    handles,
    rev,
    sync,
    disabledAdapters,
    notes,
    lists,
    reminder,
  };
}
