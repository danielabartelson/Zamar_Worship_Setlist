import { useMemo, useState } from "react";
import Ring from "./Ring";
import { ombre } from "../lib/songYears";
import { getSetlistHistory } from "../lib/songStats";
import { classifySetlists, countSongs, SERVICE_TYPES, REVIVAL_WEEK_MIN } from "../lib/services";
import { titleFromId } from "../lib/songTitles";
import "./ServiceCharts.css";

const COLORS = { "Sunday AM": "#2f382a", "Sunday PM": "#857947", Midweek: "#c4b77a", Revival: "#b25028" };

function fmtShort(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Horizontal bars: one row per song with how many times it was picked.
export function SongBars({ items, color }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="song-bars">
      {items.map((it, i) => (
        <li key={it.id}>
          <div className="song-bars-row">
            <span className="song-bars-title">{it.title}</span>
            <span className="song-bars-count">{it.count}</span>
          </div>
          <span className="song-bars-track">
            <span style={{ "--w": it.count / max, "--d": i * 0.1 + "s", background: color }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function ServiceCharts({ songs, filter, periodPrefix }) {
  const [svc, setSvc] = useState("Sunday AM");
  const [showAllRev, setShowAllRev] = useState(false);
  const [openWeek, setOpenWeek] = useState(null);

  const data = useMemo(() => {
    // Revival weeks are found from every setlist (leaving one out of the stats
    // individually still counts), so the day filter can't hide them.
    const all = classifySetlists(
      getSetlistHistory(filter).filter((sl) => !filter.hidden.includes(sl.ts) && sl.date.startsWith(periodPrefix))
    );
    const titles = {};
    songs.forEach((s) => (titles[s.id] = s.title));
    const nameOf = (id) => titles[id] || titleFromId(id);
    const named = (list) => list.map((x) => ({ ...x, title: nameOf(x.id) }));

    // Regular services follow the "days counted" choice; revival does not.
    const regular = all.filter((sl) => sl.type !== "Revival" && sl.counted);
    const revival = all.filter((sl) => sl.type === "Revival");

    const plays = { Revival: revival.reduce((n, sl) => n + sl.songIds.length, 0) };
    const top = {};
    ["Sunday AM", "Sunday PM", "Midweek"].forEach((t) => {
      const list = regular.filter((sl) => sl.type === t);
      plays[t] = list.reduce((n, sl) => n + sl.songIds.length, 0);
      top[t] = named(countSongs(list).slice(0, 6));
    });

    const weeks = {};
    revival.forEach((sl) => {
      (weeks[sl.week] = weeks[sl.week] || []).push(sl);
    });
    const revWeeks = Object.entries(weeks)
      .map(([week, list]) => ({
        week,
        setlists: list.length,
        dates: list.map((s) => s.date).sort(),
        songs: named(countSongs(list)),
      }))
      .sort((a, b) => b.week.localeCompare(a.week));

    return { plays, top, revAll: named(countSongs(revival)), revWeeks, revSetlists: revival.length };
  }, [songs, filter, periodPrefix]);

  const pickers = useMemo(() => {
    const counts = {};
    getSetlistHistory(filter)
      .filter((sl) => sl.counted && sl.date.startsWith(periodPrefix))
      .forEach((sl) => {
        const n = sl.pickedBy || "";
        counts[n] = (counts[n] || 0) + 1;
      });
    const named = Object.entries(counts)
      .filter(([n]) => n)
      .map(([n, count]) => ({ id: n, title: n, count }))
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
    return { named, unnamed: counts[""] || 0 };
  }, [filter, periodPrefix]);

  // Ring: the five most-sung revival songs, and everything else together.
  const revTop5 = data.revAll.slice(0, 5);
  const revRest = data.plays.Revival - revTop5.reduce((n, s) => n + s.count, 0);
  const revSegments = [
    ...revTop5.map((s, i) => ({ key: s.id, label: s.title, value: s.count, color: ombre(i, 6) })),
    ...(revRest > 0 ? [{ key: "rest", label: "Everything else", value: revRest, color: "#cfcdbf" }] : []),
  ];

  const totalPlays = SERVICE_TYPES.reduce((n, t) => n + (data.plays[t] || 0), 0);
  if (totalPlays === 0) return null;

  return (
    <>
      <section className="insight-card">
        <h3>Songs by service</h3>
        <p className="insight-sub">The songs picked most often at each service.</p>
        <div className="svc-chips">
          {["Sunday AM", "Sunday PM", "Midweek"].map((t) => (
            <button key={t} className={"svc-chip" + (svc === t ? " svc-chip-on" : "")} onClick={() => setSvc(t)}>
              {t}
            </button>
          ))}
        </div>
        {data.top[svc].length === 0 ? (
          <p className="insight-note">No {svc} setlists in this period.</p>
        ) : (
          <SongBars key={svc} items={data.top[svc]} color={COLORS[svc]} />
        )}
      </section>

      {pickers.named.length > 0 && (
        <section className="insight-card">
          <h3>Who's picking</h3>
          <p className="insight-sub">How many setlists each person has put together.</p>
          <SongBars items={pickers.named} color="#857947" />
          {pickers.unnamed > 0 && (
            <p className="insight-note">{pickers.unnamed} older setlists don't have a name recorded.</p>
          )}
        </section>
      )}

      {data.revSetlists === 0 && (
        <section className="insight-card">
          <h3>Revival songs</h3>
          <p className="insight-sub">
            No revival weeks yet. A week with {REVIVAL_WEEK_MIN}+ setlists (not counting Wednesday) shows up here with
            the songs sung, how often, and a week-by-week breakdown.
          </p>
        </section>
      )}

      {data.revSetlists > 0 && (
        <section className="insight-card">
          <h3>Revival songs</h3>
          <p className="insight-sub">
            Any week with {REVIVAL_WEEK_MIN}+ setlists counts as a revival week, not counting Wednesday. {data.revWeeks.length}{" "}
            {data.revWeeks.length === 1 ? "week" : "weeks"} · {data.revSetlists} setlists · {data.plays.Revival} song picks ·{" "}
            {data.revAll.length} different songs.
          </p>
          <Ring
            segments={revSegments}
            centerBig={String(data.plays.Revival)}
            centerSmall="revival picks"
          />
          <h4 className="rev-subhead">Songs sung most</h4>
          <SongBars key={showAllRev ? "all" : "top"} items={showAllRev ? data.revAll : data.revAll.slice(0, 8)} color={COLORS.Revival} />
          {data.revAll.length > 8 && (
            <button className="link-btn rev-toggle" onClick={() => setShowAllRev((v) => !v)}>
              {showAllRev ? "Show fewer" : `Show all ${data.revAll.length} songs`}
            </button>
          )}
          <h4 className="rev-subhead">Week by week</h4>
          <ul className="rev-weeks">
            {data.revWeeks.map((w) => (
              <li key={w.week} className={openWeek === w.week ? "rev-week-open" : ""}>
                <button className="rev-week-btn" onClick={() => setOpenWeek(openWeek === w.week ? null : w.week)}>
                  <span>
                    {fmtShort(w.dates[0])}
                    {w.dates.length > 1 && w.dates[0] !== w.dates[w.dates.length - 1] ? ` – ${fmtShort(w.dates[w.dates.length - 1])}` : ""}
                  </span>
                  <span>
                    {w.setlists} setlists {openWeek === w.week ? "▴" : "▾"}
                  </span>
                </button>
                {openWeek === w.week && (
                  <ul className="rev-week-songs">
                    {w.songs.map((s) => (
                      <li key={s.id}>
                        <span>{s.title}</span>
                        <span>{s.count > 1 ? `×${s.count}` : ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <p className="insight-note">Revival ignores the "days counted" choice, so Monday, Tuesday and Thursday nights still show here. Wednesday is left out.</p>
        </section>
      )}
    </>
  );
}
