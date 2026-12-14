import { useMemo } from "react";
import Ring from "./Ring";
import YearChart from "./YearChart";
import ServiceCharts from "./ServiceCharts";
import { getCountedEvents } from "../lib/songStats";
import { titleFromId } from "../lib/songTitles";
import { eraLabel, eraOrder, ombre, currentYear } from "../lib/songYears";
import { writtenEraKey, normWritten } from "../lib/yearsWritten";
import "./Insights.css";

const DAY_MS = 86400000;
function toTime(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

// Top-5 colors: one hue stepping from dark green to light khaki, so the
// biggest slice is the darkest. "Everything else" is a neutral gray.
const RANK_COLORS = ["#2f382a", "#56633f", "#857947", "#b3a66a", "#d9cf9e"];
const OTHER_COLOR = "#c9c7bb";

export default function Insights({ songs, filter, periodPrefix }) {
  const data = useMemo(() => {
    const all = getCountedEvents(filter);
    const byId = {};
    songs.forEach((s) => (byId[s.id] = s));
    const active = songs.filter((s) => !s.retired);

    // 1) Library coverage: how much of the active library was played in the last 120 days.
    const cutoff = Date.now() - 120 * DAY_MS;
    const recent = new Set(all.filter((e) => toTime(e.date) >= cutoff).map((e) => e.songId));
    const activeIds = new Set(active.map((s) => s.id));
    const usedRecent = [...recent].filter((id) => activeIds.has(id)).length;

    // The rest follows the chosen period.
    const inPeriod = all.filter((e) => e.date.startsWith(periodPrefix));
    const counts = {};
    inPeriod.forEach((e) => (counts[e.songId] = (counts[e.songId] || 0) + 1));

    let fast = 0;
    let slow = 0;
    inPeriod.forEach((e) => {
      const t = byId[e.songId] && byId[e.songId].tempo;
      if (t === "fast") fast += 1;
      else if (t === "slow") slow += 1;
    });

    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const top = ranked.slice(0, 5);
    const topSum = top.reduce((n, [, c]) => n + c, 0);
    const rest = inPeriod.length - topSum;

    return { total: inPeriod.length, usedRecent, activeCount: active.length, fast, slow, top, topSum, rest, byId };
  }, [songs, filter, periodPrefix]);

  // Library by era: what share of the ACTIVE library each era makes up.
  const activeSongs = songs.filter((s) => !s.retired);
  const lastYear = Math.max(currentYear(), ...activeSongs.map((s) => normWritten(s.yearWritten)).filter((y) => typeof y === "number"));
  const order = eraOrder(lastYear);
  const eraCounts = {};
  let eraUnset = 0;
  activeSongs.forEach((s) => {
    const k = writtenEraKey(s.yearWritten);
    if (k == null) eraUnset += 1;
    else eraCounts[k] = (eraCounts[k] || 0) + 1;
  });
  const eraSegments = [
    ...order
      .filter((k) => eraCounts[k] > 0)
      .map((k, i, arr) => ({ key: k, label: eraLabel(k), value: eraCounts[k], color: ombre(i, arr.length) })),
    ...(eraUnset > 0 ? [{ key: "unset", label: "Not set yet", value: eraUnset, color: "#cfcdbf" }] : []),
  ];

  const pct = data.activeCount ? Math.round((data.usedRecent / data.activeCount) * 100) : 0;
  const unused = Math.max(data.activeCount - data.usedRecent, 0);
  const title = (id) => (data.byId[id] ? data.byId[id].title : titleFromId(id));

  return (
    <div className="insights">
      <section className="insight-card">
        <h3>New songs by year</h3>
        <p className="insight-sub">The year each song was added to your library (not when it was written). Tap a column to see them.</p>
        <YearChart songs={songs} />
      </section>

      <section className="insight-card">
        <h3>Library by era</h3>
        <p className="insight-sub">What share of your active library was written in each era, oldest to newest.</p>
        <Ring segments={eraSegments} centerBig={String(activeSongs.length)} centerSmall="active songs" />
      </section>

      <ServiceCharts songs={songs} filter={filter} periodPrefix={periodPrefix} />

      <section className="insight-card">
        <h3>Library freshness</h3>
        <p className="insight-sub">How much of your library you've actually used in the last 120 days.</p>
        <Ring
          segments={[{ key: "used", label: "Played", value: data.usedRecent, color: "#857947" }, { key: "unused", label: "Not played", value: unused, color: "#e0dcc8" }]}
          centerBig={pct + "%"}
          centerSmall="of library played"
        />
        <p className="insight-note">
          {unused} songs haven't been on a setlist in 120+ days.
        </p>
      </section>

      <section className="insight-card">
        <h3>Your rotation</h3>
        <p className="insight-sub">
          How much of the time your five most-played songs fill the setlist.
        </p>
        <Ring
          segments={[
            ...data.top.map(([id, c], i) => ({ key: id, label: title(id), value: c, color: RANK_COLORS[i] })),
            ...(data.rest > 0 ? [{ key: "rest", label: "Everything else", value: data.rest, color: OTHER_COLOR }] : []),
          ]}
          centerBig={Math.round((data.topSum / Math.max(data.total, 1)) * 100) + "%"}
          centerSmall="top 5 songs"
        />
      </section>
    </div>
  );
}
