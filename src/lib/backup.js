// Backup & Restore: everything the app remembers on THIS device (setlist
// history, the setlist in progress, and any song changes that haven't been
// published) goes into one small file, and can be loaded back on another
// device. The GitHub publishing token is deliberately NOT included -- it's
// a password, so each device gets its own.

const KEYS = {
  usage: "arw-worship-song-usage",
  draft: "arw-worship-draft",
  source: "arw-worship-current-source",
  lastSetlist: "arw-worship-last-setlist",
  overrides: "arw-worship-song-overrides",
  added: "arw-worship-added-songs",
  deleted: "arw-worship-deleted-songs",
  statsFilter: "arw-worship-stats-filter",
  pickerNames: "arw-worship-picker-names",
  reviewed: "arw-worship-reviewed",
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* storage full/blocked -- nothing more we can do */
  }
}

export function buildBackup() {
  return {
    app: "zamar-setlist",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      usage: readJson(KEYS.usage, []),
      draft: readJson(KEYS.draft, null),
      source: readJson(KEYS.source, null),
      lastSetlist: readJson(KEYS.lastSetlist, null),
      overrides: readJson(KEYS.overrides, {}),
      added: readJson(KEYS.added, []),
      deleted: readJson(KEYS.deleted, []),
      statsFilter: readJson(KEYS.statsFilter, null),
      pickerNames: readJson(KEYS.pickerNames, []),
      reviewed: readJson(KEYS.reviewed, []),
    },
  };
}

export function backupFileName() {
  return `zamar-setlist-backup-${new Date().toISOString().slice(0, 10)}.json`;
}

// Returns { ok:true, summary } for a usable backup, else { ok:false, error }.
export function inspectBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: "That doesn't look like a Zamar Setlist backup file." };
  }
  if (!parsed || parsed.app !== "zamar-setlist" || !parsed.data) {
    return { ok: false, error: "That doesn't look like a Zamar Setlist backup file." };
  }
  const usage = Array.isArray(parsed.data.usage) ? parsed.data.usage : [];
  const setlistCount = new Set(usage.map((e) => e.ts)).size;
  return {
    ok: true,
    parsed,
    summary: {
      setlists: setlistCount,
      plays: usage.length,
      savedOn: parsed.exportedAt ? parsed.exportedAt.slice(0, 10) : "",
      hasDraft: Boolean(parsed.data.draft && Object.keys(parsed.data.draft.choices || {}).length),
      songChanges:
        Object.keys(parsed.data.overrides || {}).length + (parsed.data.added || []).length,
    },
  };
}

// Adds the backup's information to this device. Nothing already here is
// thrown away: history is merged (no duplicates), and a setlist in progress
// is only brought over if this device doesn't already have one.
export function restoreBackup(parsed) {
  const d = parsed.data;

  const mine = readJson(KEYS.usage, []);
  const seen = new Set(mine.map((e) => `${e.ts}|${e.songId}|${e.slot}`));
  const merged = [...mine];
  (d.usage || []).forEach((e) => {
    const id = `${e.ts}|${e.songId}|${e.slot}`;
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(e);
    }
  });
  writeJson(KEYS.usage, merged);

  const myDraft = readJson(KEYS.draft, null);
  const myHasSongs = myDraft && Object.keys(myDraft.choices || {}).some((k) => myDraft.choices[k]);
  if (d.draft && !myHasSongs) {
    writeJson(KEYS.draft, d.draft);
    if (d.source) writeJson(KEYS.source, d.source);
  }
  if (d.lastSetlist && !readJson(KEYS.lastSetlist, null)) writeJson(KEYS.lastSetlist, d.lastSetlist);

  writeJson(KEYS.overrides, { ...(d.overrides || {}), ...readJson(KEYS.overrides, {}) });

  const myAdded = readJson(KEYS.added, []);
  const addedIds = new Set(myAdded.map((s) => s.id));
  writeJson(KEYS.added, [...myAdded, ...(d.added || []).filter((s) => !addedIds.has(s.id))]);

  const myDeleted = readJson(KEYS.deleted, []);
  writeJson(KEYS.deleted, [...new Set([...myDeleted, ...(d.deleted || [])])]);

  if (d.statsFilter && !readJson(KEYS.statsFilter, null)) writeJson(KEYS.statsFilter, d.statsFilter);

  const names = [...new Set([...readJson(KEYS.pickerNames, []), ...(d.pickerNames || [])])].sort((a, b) => a.localeCompare(b));
  writeJson(KEYS.pickerNames, names);

  writeJson(KEYS.reviewed, [...new Set([...readJson(KEYS.reviewed, []), ...(d.reviewed || [])])]);
  writeJson("arw-worship-reviewed-dirty", true);
}
