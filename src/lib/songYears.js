// "Year added" for each song: lets the Charts page show how many songs the
// church has added year by year, and how the library breaks down by era.
// A song's yearAdded is a year (2020-2050), a decade for older songs
// ("1990s", "2000s", "2010s"), "pre-1990", or missing when not set yet.

export const PRE_1990 = "pre-1990";
export const OLD_ERAS = [PRE_1990, "1990s", "2000s", "2010s"];
export const FIRST_YEAR = 2020;
export const LAST_YEAR = 2050;

const OLD_LABELS = { [PRE_1990]: "Before 1990", "1990s": "1990s", "2000s": "2000s", "2010s": "2010s" };

// What the spinning dial offers, top to bottom.
export const YEAR_OPTIONS = [
  { value: null, label: "Not set" },
  ...OLD_ERAS.map((e) => ({ value: e, label: OLD_LABELS[e] })),
  ...Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => ({
    value: FIRST_YEAR + i,
    label: String(FIRST_YEAR + i),
  })),
];

export function normYear(v) {
  if (OLD_ERAS.includes(v)) return v;
  const n = Number(v);
  return Number.isInteger(n) && n >= FIRST_YEAR && n <= LAST_YEAR ? n : null;
}

export function currentYear() {
  return new Date().getFullYear();
}

// Eras for the "Library by era" ring: each older decade, then 2020-2024
// together, then every year on its own from 2025 on.
export function eraKey(v) {
  const y = normYear(v);
  if (y == null) return null;
  if (typeof y === "string") return y;
  return y <= 2024 ? "2020-24" : String(y);
}
export function eraLabel(key) {
  if (key === "pre-1950") return "Before 1950";
  if (OLD_LABELS[key]) return OLD_LABELS[key];
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  return m ? `${m[1]}–${m[1].slice(0, 2)}${m[2]}` : key;
}
// "Library by era" slices, oldest first: before 1950, 1950-1979, then every
// decade from the 1980s to the 2010s, then every five years from 2020 on.
export function eraOrder(lastYear) {
  const keys = ["pre-1950", "1950-79"];
  for (let d = 1980; d < 2020; d += 10) keys.push(`${d}s`);
  for (let y = 2020; y <= Math.max(lastYear, 2025); y += 5) keys.push(`${y}-${String(y + 4).slice(2)}`);
  return keys;
}

// A muted yellow that deepens step by step into a rusty orange.
const FROM = [222, 199, 112];
const TO = [168, 66, 58]; // a muted red
export function ombre(i, n) {
  const t = n <= 1 ? 0 : i / (n - 1);
  const c = FROM.map((a, k) => Math.round(a + (TO[k] - a) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
