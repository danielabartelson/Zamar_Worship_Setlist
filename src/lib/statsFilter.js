// Which setlists count toward History totals and stats. You can leave out a
// whole day of the week (say every Monday, Tuesday and Thursday set) or
// individual setlists. Nothing is deleted -- left-out setlists stay in the
// History list (dimmed) and can be counted again at any time.

const KEY = "arw-worship-stats-filter";

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function loadStatsFilter() {
  try {
    const raw = localStorage.getItem(KEY);
    const f = raw ? JSON.parse(raw) : {};
    return {
      days: Array.isArray(f.days) ? f.days : [], // weekday numbers left out (0 = Sunday)
      hidden: Array.isArray(f.hidden) ? f.hidden : [], // setlist timestamps left out
    };
  } catch (e) {
    return { days: [], hidden: [] };
  }
}

export function saveStatsFilter(filter) {
  try {
    localStorage.setItem(KEY, JSON.stringify(filter));
  } catch (e) {
    /* ignore storage errors */
  }
}

export function weekdayOf(iso) {
  const [y, m, d] = (iso || "").split("-").map(Number);
  if (!y || !m || !d) return -1;
  return new Date(y, m - 1, d).getDay();
}

export function isCounted(date, ts, filter) {
  if (filter.hidden.includes(ts)) return false;
  return !filter.days.includes(weekdayOf(date));
}
