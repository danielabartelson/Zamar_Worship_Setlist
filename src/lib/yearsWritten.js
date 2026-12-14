// "Year written": when a song was first written or released.
// A starter list ships with the app (src/data/yearsWritten.json). Anything
// typed in on Edit Song is saved on the song itself and wins over the list.
import seed from "../data/yearsWritten.json";

export function normWritten(v) {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1000 && n <= 2100 ? n : null;
}

export function withWrittenYears(songs) {
  return songs.map((s) => {
    const own = normWritten(s.yearWritten);
    if (own != null) return s.yearWritten === own ? s : { ...s, yearWritten: own };
    return seed[s.id] ? { ...s, yearWritten: seed[s.id] } : s;
  });
}

// Eras for the "Library by era" ring, based on the year written.
export function writtenEraKey(v) {
  const y = normWritten(v);
  if (y == null) return null;
  if (y < 1950) return "pre-1950";
  if (y < 1980) return "1950-79";
  if (y < 2020) return `${Math.floor(y / 10) * 10}s`; // 1980s, 1990s, 2000s, 2010s
  const start = 2020 + Math.floor((y - 2020) / 5) * 5; // 2020-24, 2025-29, 2030-34...
  return `${start}-${String(start + 4).slice(2)}`;
}
