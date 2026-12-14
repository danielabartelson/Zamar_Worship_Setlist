import { useMemo, useState } from "react";
import Ring from "./Ring";
import PublishSetup from "./PublishSetup";
import {
  getReviewedIds,
  setReviewed,
  isReviewedDirty,
  markReviewedSynced,
  buildPublishedReviewed,
} from "../lib/reviewed";
import { getSyncSettings, saveSyncSettings, syncReviewedToGitHub } from "../lib/syncSongs";
import "./ReviewList.css";

const FILTERS = [
  { id: "todo", label: "To check" },
  { id: "done", label: "Reviewed" },
  { id: "all", label: "All" },
];

// The review (QC) checklist: tick a song once you've reviewed or fixed it.
// The ring at the top shows how much of the active library is still left.
export default function ReviewList({ songs, onEditSong }) {
  const [reviewed, setReviewedIds] = useState(getReviewedIds);
  const [filter, setFilter] = useState("todo");
  const [query, setQuery] = useState("");
  const [dirty, setDirty] = useState(isReviewedDirty);
  const [settings, setSettings] = useState(getSyncSettings);
  const [sync, setSync] = useState(null); // null | { kind: "saving" | "ok" | "error", text }
  const hasToken = settings.token.trim().length > 0;

  const active = useMemo(
    () => songs.filter((s) => !s.retired).sort((a, b) => a.title.localeCompare(b.title)),
    [songs]
  );
  const done = useMemo(() => new Set(reviewed), [reviewed]);
  const doneCount = active.filter((s) => done.has(s.id)).length;
  const left = active.length - doneCount;
  const leftPct = active.length ? Math.round((left / active.length) * 100) : 0;

  const shown = active.filter((s) => {
    if (filter === "todo" && done.has(s.id)) return false;
    if (filter === "done" && !done.has(s.id)) return false;
    const q = query.trim().toLowerCase();
    return !q || s.title.toLowerCase().includes(q);
  });

  function toggle(id) {
    setReviewedIds(setReviewed(id, !done.has(id)));
    setDirty(true);
    setSync(null);
  }

  async function handleSync() {
    saveSyncSettings(settings);
    setSync({ kind: "saving", text: "Syncing…" });
    const content = buildPublishedReviewed();
    const result = await syncReviewedToGitHub(content, settings);
    if (result.ok) {
      markReviewedSynced(result.updatedAt);
      setDirty(false);
      setSync({ kind: "ok", text: "Synced — your other devices get it in about 1–2 minutes." });
    } else {
      setSync({ kind: "error", text: result.error });
    }
  }

  return (
    <div className="review">
      <div className="review-head">
        <Ring
          segments={[
            { key: "done", label: "Reviewed", value: doneCount, color: "#857947" },
            { key: "left", label: "Left to check", value: left, color: "#dcd6bb" },
          ]}
          centerBig={leftPct + "%"}
          centerSmall="left to check"
        />
      </div>

      <div className="review-sync">
        {hasToken && (
          <div className="review-sync-row">
            <span className={"review-sync-state" + (dirty ? " review-sync-dirty" : "")}>
              {dirty ? "Changes not synced yet" : "Checklist is synced"}
            </span>
            <button className="review-sync-btn" onClick={handleSync} disabled={sync && sync.kind === "saving"}>
              {sync && sync.kind === "saving" ? "Syncing…" : "Sync checklist"}
            </button>
          </div>
        )}
        {sync && sync.kind !== "saving" && <p className={"review-sync-msg review-sync-" + sync.kind}>{sync.text}</p>}
        {!hasToken && (
          <>
            <p className="review-sync-help">
              To share this checklist between your phone and tablet, connect publishing (the same one-time token used
              when editing songs).
            </p>
            <PublishSetup settings={settings} onChange={setSettings} />
          </>
        )}
      </div>

      <input
        type="text"
        placeholder="Search songs…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="review-filters">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            className={"sort-chip" + (filter === f.id ? " sort-chip-active" : "")}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ul className="review-list">
        {shown.length === 0 && (
          <li className="review-empty">
            {filter === "todo" && !query ? "Everything has been reviewed. Nice work!" : "No songs to show."}
          </li>
        )}
        {shown.map((s) => (
          <li key={s.id} className="review-row">
            <button
              className={"review-check" + (done.has(s.id) ? " review-check-on" : "")}
              aria-label={(done.has(s.id) ? "Mark as not reviewed: " : "Mark as reviewed: ") + s.title}
              aria-pressed={done.has(s.id)}
              onClick={() => toggle(s.id)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </button>
            <span className={"review-title" + (done.has(s.id) ? " review-title-done" : "")} onClick={() => toggle(s.id)}>
              {s.title}
            </span>
            {onEditSong && (
              <button className="link-btn review-edit" onClick={() => onEditSong(s.id)}>
                Edit
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
