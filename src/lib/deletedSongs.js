// Songs deleted from the Library. Deleting hides the song on this device
// right away (the bundled songs.json still contains it until the next
// published update rebuilds the app), so we keep a small list of deleted
// ids here. Once the published songs.json no longer has the song, the id
// is dropped from this list (see pruneLocal.js).

const KEY = "arw-worship-deleted-songs";

export function getDeletedIds() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

export function saveDeletedIds(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (e) {
    /* ignore storage errors */
  }
}

export function markDeleted(id) {
  const list = getDeletedIds();
  if (!list.includes(id)) saveDeletedIds([...list, id]);
}

export function withoutDeleted(songs) {
  const gone = new Set(getDeletedIds());
  return gone.size ? songs.filter((s) => !gone.has(s.id)) : songs;
}
