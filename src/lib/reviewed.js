// The review (QC) checklist: which songs have been checked over.
//
// Each device keeps its own working copy. "Sync checklist" publishes it for
// every device (a small file in the app's GitHub repo); a device with no
// unsynced ticks picks up the newest published copy automatically when the
// app updates.
import published from "../data/reviewed.json";

const KEY = "arw-worship-reviewed";
const DIRTY_KEY = "arw-worship-reviewed-dirty"; // ticks not synced yet
const BASE_KEY = "arw-worship-reviewed-base"; // which published copy this device last took

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* ignore storage errors */
  }
}

export function getReviewedIds() {
  const list = read(KEY, []);
  return Array.isArray(list) ? list : [];
}

export function isReviewedDirty() {
  return read(DIRTY_KEY, false) === true;
}

export function setReviewed(id, on) {
  const list = getReviewedIds().filter((x) => x !== id);
  if (on) list.push(id);
  write(KEY, list);
  write(DIRTY_KEY, true);
  return list;
}

// Runs when the app opens: take the newest published checklist unless this
// device has ticks of its own that haven't been synced yet.
export function adoptPublishedReviewed() {
  const base = Number(read(BASE_KEY, 0)) || 0;
  const updatedAt = Number(published.updatedAt) || 0;
  if (updatedAt > base) {
    if (!isReviewedDirty()) write(KEY, published.ids || []);
    write(BASE_KEY, updatedAt);
  }
}

export function markReviewedSynced(updatedAt) {
  write(DIRTY_KEY, false);
  write(BASE_KEY, updatedAt);
}

// Content for the published file.
export function buildPublishedReviewed() {
  return { updatedAt: Date.now(), ids: getReviewedIds() };
}
