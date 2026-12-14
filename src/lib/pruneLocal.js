// Once a song change has been published for everyone and the app has
// rebuilt, this device's own saved copy is redundant. Clearing it matters:
// otherwise an old local copy would keep hiding later edits made from
// another device. Runs once each time the app opens.
import { getOverrides } from "./songOverrides";
import { getAddedSongs } from "./addedSongs";
import { getDeletedIds, saveDeletedIds } from "./deletedSongs";

const OVERRIDES_KEY = "arw-worship-song-overrides";
const ADDED_KEY = "arw-worship-added-songs";

// A missing "retired" flag means the same as retired: false.
const norm = (k, v) => (k === "retired" ? Boolean(v) : k === "yearAdded" ? (v == null ? null : v) : k === "defaultShift" ? v || 0 : k === "yearWritten" ? (v == null ? null : v) : v);

export function pruneLocalSongs(bundledSongs) {
  try {
    const byId = {};
    bundledSongs.forEach((s) => (byId[s.id] = s));

    const overrides = getOverrides();
    let changed = false;
    Object.keys(overrides).forEach((id) => {
      const base = byId[id];
      if (!base) return;
      const same = Object.keys(overrides[id]).every(
        (k) => JSON.stringify(norm(k, overrides[id][k])) === JSON.stringify(norm(k, base[k]))
      );
      if (same) {
        delete overrides[id];
        changed = true;
      }
    });
    if (changed) localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));

    // A deleted song is no longer deleted-on-this-device once the published
    // list has caught up and no longer contains it.
    const deleted = getDeletedIds();
    const stillThere = deleted.filter((id) => byId[id]);
    if (stillThere.length !== deleted.length) saveDeletedIds(stillThere);

    const added = getAddedSongs();
    const keep = added.filter((s) => !byId[s.id]);
    if (keep.length !== added.length) localStorage.setItem(ADDED_KEY, JSON.stringify(keep));
  } catch (e) {
    /* ignore storage errors */
  }
}
