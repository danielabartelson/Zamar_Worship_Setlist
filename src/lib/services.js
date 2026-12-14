// Sorting setlists into kinds of service, for the Charts page.
//
//  - Revival: any week with 4 or more setlists (a Sunday-to-Saturday week),
//    or any setlist whose service name says "revival".
//    Wednesdays are left out of revival and stay regular Midweek services.
//  - Otherwise: Sunday AM, Sunday PM, or Midweek (any non-Sunday).
import { weekdayOf } from "./statsFilter";

export const SERVICE_TYPES = ["Sunday AM", "Sunday PM", "Midweek", "Revival"];
export const REVIVAL_WEEK_MIN = 4;

// The Sunday that starts the week a date falls in, as YYYY-MM-DD.
export function weekStart(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d - weekdayOf(iso));
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

function regularType(sl) {
  const text = (sl.service || "").toLowerCase();
  if (weekdayOf(sl.date) === 0) {
    return /\b(pm|evening|night)\b/.test(text) ? "Sunday PM" : "Sunday AM";
  }
  return "Midweek";
}

// Adds `type` to each setlist. Weeks with 4+ setlists are revival weeks.
export function classifySetlists(setlists) {
  const perWeek = {};
  setlists.forEach((sl) => {
    const w = weekStart(sl.date);
    perWeek[w] = (perWeek[w] || 0) + 1;
  });
  return setlists.map((sl) => {
    const week = weekStart(sl.date);
    // Wednesday is the regular midweek service, so it never counts as revival.
    const revival = (perWeek[week] >= REVIVAL_WEEK_MIN || /revival/i.test(sl.service || "")) && weekdayOf(sl.date) !== 3;
    return { ...sl, week, type: revival ? "Revival" : regularType(sl) };
  });
}

export function countSongs(setlists) {
  const counts = {};
  setlists.forEach((sl) => sl.songIds.forEach((id) => (counts[id] = (counts[id] || 0) + 1)));
  return Object.entries(counts)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}
