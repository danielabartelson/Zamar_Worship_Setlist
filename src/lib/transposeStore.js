// Remembers, per song, how many half steps it has been moved on this device.
// Cleared whenever a new setlist is made, so last week's key never lingers.
const KEY = "arw-worship-transpose";

export function loadShifts() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function saveShifts(map) {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function clearShifts() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

// Forget moved keys for songs that are no longer in the setlist.
export function keepShiftsFor(songIds) {
  const keep = new Set(songIds);
  const cur = loadShifts();
  const next = {};
  for (const id of Object.keys(cur)) if (keep.has(id)) next[id] = cur[id];
  saveShifts(next);
}
