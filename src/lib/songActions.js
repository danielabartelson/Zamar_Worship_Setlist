// Retire / restore / delete a song. Each one changes this device right
// away and, when the GitHub token is set up here, publishes the new song
// list for everyone too.
import { setOverride, clearOverride } from "./songOverrides";
import { removeAddedSong } from "./addedSongs";
import { markDeleted } from "./deletedSongs";
import { getSyncSettings, syncSongsToGitHub } from "./syncSongs";

async function publish(songs, message) {
  const settings = getSyncSettings();
  if (!settings.token.trim()) return { ok: true, local: true };
  const result = await syncSongsToGitHub(songs, settings, message);
  return { ...result, local: false };
}

// `songs` = every non-deleted song (active + retired), as currently shown.
export function setRetired(song, retired, songs) {
  setOverride(song.id, { retired });
  const next = songs.map((s) => (s.id === song.id ? { ...s, retired } : s));
  return publish(next, `${retired ? "Retire" : "Restore"} song: ${song.title}`);
}

export function deleteSong(song, songs) {
  markDeleted(song.id);
  removeAddedSong(song.id);
  clearOverride(song.id);
  const next = songs.filter((s) => s.id !== song.id);
  return publish(next, `Delete song: ${song.title}`);
}

// Plain-language result text for the on-screen notice.
export function resultText(kind, title, result) {
  if (!result.ok) return { kind: "error", text: result.error };
  const verb = { retire: "retired", restore: "restored to the library", delete: "deleted" }[kind];
  const base = `"${title}" ${verb}.`;
  return {
    kind: "ok",
    text: result.local
      ? `${base} Saved on this device only (no publishing token here).`
      : `${base} Published for everyone — live in about 1–2 minutes.`,
  };
}
