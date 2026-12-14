import { useMemo, useState } from "react";
import { OLD_ERAS, FIRST_YEAR, normYear, currentYear, eraLabel } from "../lib/songYears";
import "./YearChart.css";

// Songs added per year, as columns that grow up from the baseline. Tap a
// column to see which songs it holds.
export default function YearChart({ songs }) {
  const [picked, setPicked] = useState(null);

  const data = useMemo(() => {
    const byKey = new Map();
    let unset = 0;
    songs.forEach((s) => {
      const y = normYear(s.yearAdded);
      if (y == null) unset += 1;
      else {
        if (!byKey.has(y)) byKey.set(y, []);
        byKey.get(y).push(s.title);
      }
    });
    const years = [...byKey.keys()].filter((k) => typeof k === "number");
    const last = Math.max(currentYear(), ...years, FIRST_YEAR);
    const SHORT = { "pre-1990": "<1990", "1990s": "90s", "2000s": "00s", "2010s": "10s" };
    const cols = OLD_ERAS.map((e) => ({ key: e, label: SHORT[e], full: eraLabel(e), titles: byKey.get(e) || [] }));
    for (let y = FIRST_YEAR; y <= last; y += 1) cols.push({ key: y, label: String(y), full: String(y), titles: byKey.get(y) || [] });
    const max = 8; // room for about 8 new songs a year; taller counts just fill the column
    const thisYear = (byKey.get(currentYear()) || []).length;
    return { cols, max, unset, thisYear, total: songs.length - unset };
  }, [songs]);

  const sel = data.cols.find((c) => c.key === picked);

  return (
    <div className="year-chart">
      <div className="year-hero">
        <span className="year-hero-num">+{data.thisYear}</span>
        <span className="year-hero-text">songs added in {currentYear()}</span>
      </div>
      <div className="year-bars" role="img" aria-label="Songs added each year">
        {data.cols.map((c, i) => (
          <button
            key={c.key}
            className={"year-col" + (picked === c.key ? " year-col-on" : "") + (picked != null && picked !== c.key ? " year-col-dim" : "")}
            onClick={() => setPicked(picked === c.key ? null : c.key)}
          >
            <span className="year-count">{c.titles.length}</span>
            <span className="year-track">
              <span className="year-bar" style={{ "--h": Math.min(c.titles.length / data.max, 1), "--d": i * 0.13 + "s" }} />
            </span>
            <span className="year-label">{c.label}</span>
          </button>
        ))}
      </div>
      {sel && (
        <div className="year-songs">
          <strong>{sel.full}</strong>
          {sel.titles.length === 0 ? (
            <span> — no songs marked for this year.</span>
          ) : (
            <span>: {[...sel.titles].sort((a, b) => a.localeCompare(b)).join(" · ")}</span>
          )}
        </div>
      )}
      {data.unset > 0 && (
        <p className="year-note">
          {data.unset} songs don't have a year yet. Open a song's Edit page and pick its "Year added".
        </p>
      )}
    </div>
  );
}
