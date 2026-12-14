import { useEffect, useMemo, useState } from "react";
import {
  buildHistoryTree,
  getPeriodOptions,
  getSetlistHistory,
  getSongStatsForPeriod,
} from "../lib/songStats";
import BackupPanel from "./BackupPanel";
import Insights from "./Insights";
import ReviewList from "./ReviewList";
import { DAY_NAMES, loadStatsFilter, saveStatsFilter, weekdayOf } from "../lib/statsFilter";
import { titleFromId } from "../lib/songTitles";
import "./History.css";

function fmtDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function fmtLast(iso) {
  if (!iso) return "Never";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const SORTS = [
  { id: "most", label: "Most played" },
  { id: "least", label: "Least played" },
  { id: "stale", label: "Not played in a while" },
  { id: "az", label: "A–Z" },
];

// Counts up from 0 to the real number over about 2 seconds.
function CountUp({ value, duration = 1800 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return undefined;
    }
    let frame;
    const start = performance.now();
    function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      setN(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return <>{n}</>;
}

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// Remember which History tab you were on (e.g. when you jump to Edit Song and come back).
let lastTab = "insights";

export default function History({ songs, onEditSong }) {
  const [tab, setTabState] = useState(lastTab);
  const setTab = (t) => {
    lastTab = t;
    setTabState(t);
  };
  const [showBackup, setShowBackup] = useState(false);
  const [filter, setFilter] = useState(loadStatsFilter);
  const history = useMemo(() => getSetlistHistory(filter), [filter]);
  const tree = useMemo(() => buildHistoryTree(history), [history]);
  const periods = useMemo(() => getPeriodOptions(tree), [tree]);
  // Song Stats opens on the current year's full-year view (falls back to the newest period).
  const [period, setPeriod] = useState(() => {
    const thisYear = "year:" + new Date().getFullYear();
    return periods.some((p) => p.value === thisYear) ? thisYear : periods[0]?.value || "all";
  });
  const [insightPeriod, setInsightPeriod] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("most");

  function changeFilter(next) {
    saveStatsFilter(next);
    setFilter(next);
  }
  function toggleDay(d) {
    changeFilter({
      ...filter,
      days: filter.days.includes(d) ? filter.days.filter((x) => x !== d) : [...filter.days, d],
    });
  }
  function toggleSetlist(ts) {
    changeFilter({
      ...filter,
      hidden: filter.hidden.includes(ts) ? filter.hidden.filter((x) => x !== ts) : [...filter.hidden, ts],
    });
  }
  // How many saved setlists fall on each day of the week.
  const dayCounts = useMemo(() => {
    const c = [0, 0, 0, 0, 0, 0, 0];
    history.forEach((sl) => {
      const d = weekdayOf(sl.date);
      if (d >= 0) c[d] += 1;
    });
    return c;
  }, [history]);
  const leftOut = history.filter((sl) => !sl.counted).length;

  const titleById = useMemo(() => {
    const m = {};
    songs.forEach((s) => (m[s.id] = s.title));
    return m;
  }, [songs]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = getSongStatsForPeriod(songs, period, filter).filter(
      (r) => !q || r.title.toLowerCase().includes(q)
    );
    const byTitle = (a, b) => a.title.localeCompare(b.title);
    if (sort === "az") list.sort(byTitle);
    else if (sort === "least") list.sort((a, b) => a.count - b.count || byTitle(a, b));
    else if (sort === "stale")
      list.sort((a, b) => (a.lastPlayed || "").localeCompare(b.lastPlayed || "") || byTitle(a, b));
    else list.sort((a, b) => b.count - a.count || byTitle(a, b));
    return list;
  }, [songs, period, query, sort, filter]);

  const periodTotal = rows.reduce((n, r) => n + r.count, 0);
  const maxCount = rows.reduce((m, r) => Math.max(m, r.count), 0);

  const periodSelect = (value, onChange) => (
    <select className="history-period" value={value} onChange={(e) => onChange(e.target.value)}>
      {periods.map((p) => (
        <option key={p.value} value={p.value}>
          {p.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="history">
      <div className="history-top">
        <h1 className="history-heading">History</h1>
        <button className="history-backup-btn" onClick={() => setShowBackup(true)}>
          Backup
        </button>
      </div>

      {showBackup ? (
        <BackupPanel onClose={() => setShowBackup(false)} />
      ) : (
        <>
          <div className="history-seg">
            <button
              className={tab === "setlists" ? "seg-active" : ""}
              onClick={() => setTab("setlists")}
            >
              Setlists
            </button>
            <button className={tab === "stats" ? "seg-active" : ""} onClick={() => setTab("stats")}>
              Song Stats
            </button>
            <button
              className={tab === "insights" ? "seg-active" : ""}
              onClick={() => setTab("insights")}
            >
              Charts
            </button>
            <button className={tab === "review" ? "seg-active" : ""} onClick={() => setTab("review")}>
              Review
            </button>
          </div>

          {history.length > 0 && tab !== "review" && (
            <div className="day-filter">
              <div className="day-filter-label">
                Days counted in totals &amp; stats
                {leftOut > 0 && <span> · {plural(leftOut, "setlist")} left out</span>}
              </div>
              <div className="day-chips">
                {DAY_NAMES.map((n, d) =>
                  dayCounts[d] > 0 ? (
                    <button
                      key={n}
                      className={"day-chip" + (filter.days.includes(d) ? "" : " day-chip-on")}
                      onClick={() => toggleDay(d)}
                      aria-pressed={!filter.days.includes(d)}
                    >
                      {n} <em>{dayCounts[d]}</em>
                    </button>
                  ) : null
                )}
              </div>
            </div>
          )}

          {tab === "setlists" && (
            <div className="history-scroll">
              {tree.length === 0 && (
                <p className="history-empty">
                  No setlists yet. Each time you tap Generate Setlist, it's saved here.
                </p>
              )}
              {tree.map((y) => (
                <section key={y.year}>
                  <div className="history-year">
                    <span className="history-year-name">{y.year} total</span>
                    <span>
                      <CountUp value={y.setlists} /> {y.setlists === 1 ? "setlist" : "setlists"} ·{" "}
                      <CountUp value={y.songs} /> {y.songs === 1 ? "song" : "songs"}
                    </span>
                  </div>
                  {y.months.map((m) => (
                    <div key={m.key}>
                      <div className="history-month">
                        <span>{m.label}</span>
                        <span className="history-month-count">
                          {plural(m.counted, "setlist")} · {plural(m.songs, "song")}
                        </span>
                      </div>
                      {m.setlists.map((sl) => (
                        <div
                          className={"history-card" + (sl.counted ? "" : " history-card-off")}
                          key={sl.ts}
                        >
                          <div className="history-card-top">
                            <span className="history-card-date">{fmtDate(sl.date)}</span>
                            <span className="history-card-service">
                              {sl.service || "Sunday Service"}
                              {sl.pickedBy ? ` · ${sl.pickedBy}` : ""}
                            </span>
                          </div>
                          {!sl.counted && <div className="history-card-flag">Not counted in stats</div>}
                          <ol className="history-songs">
                            {sl.songIds.map((id, i) => (
                              <li key={i}>{titleById[id] || titleFromId(id)}</li>
                            ))}
                          </ol>
                          {(sl.counted || filter.hidden.includes(sl.ts)) && (
                            <button
                              className="link-btn history-leave-btn"
                              onClick={() => toggleSetlist(sl.ts)}
                            >
                              {sl.counted ? "Leave this setlist out of stats" : "Count this setlist again"}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </section>
              ))}
            </div>
          )}

          {tab === "review" && (
            <div className="history-scroll">
              <ReviewList songs={songs} onEditSong={onEditSong} />
            </div>
          )}

          {tab === "insights" && (
            <div className="history-stats">
              {periodSelect(insightPeriod, setInsightPeriod)}
              <div className="history-scroll">
                <Insights
                  key={insightPeriod + JSON.stringify(filter)}
                  songs={songs}
                  filter={filter}
                  periodPrefix={insightPeriod === "all" ? "" : insightPeriod.split(":")[1]}
                />
              </div>
            </div>
          )}

          {tab === "stats" && (
            <div className="history-stats">
              {periodSelect(period, setPeriod)}
              <div className="history-period-total">
                <CountUp value={periodTotal} key={period + periodTotal} />{" "}
                {periodTotal === 1 ? "song play" : "song plays"} in this period
              </div>
              <input
                type="text"
                placeholder="Search songs…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="history-sorts">
                {SORTS.map((s) => (
                  <button
                    key={s.id}
                    className={"sort-chip" + (sort === s.id ? " sort-chip-active" : "")}
                    onClick={() => setSort(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="history-scroll">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Song</th>
                      <th className="num">Count</th>
                      <th className="num">Last played</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.songId}>
                        <td>
                          {r.title}
                          {r.count > 0 && (
                            <span className="stat-bar">
                              <span style={{ "--w": r.count / maxCount }} />
                            </span>
                          )}
                        </td>
                        <td className="num">{r.count}</td>
                        <td className="num last">{fmtLast(r.lastPlayed)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
