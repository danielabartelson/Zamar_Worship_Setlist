import { useMemo, useState, useCallback, useRef } from "react";
import SetlistPicker from "./components/SetlistPicker";
import SetlistViewer from "./components/SetlistViewer";
import SongEditor from "./components/SongEditor";
import SongLibrary from "./components/SongLibrary";
import EditSong from "./components/EditSong";
import History from "./components/History";
import BottomNav from "./components/BottomNav";
import { sampleSongs } from "./data/sampleSongs";
import { decodeSetlist, getRememberedSetlist, rememberSetlist } from "./lib/setlistCode";
import { applyOverrides } from "./lib/songOverrides";
import { getAddedSongs } from "./lib/addedSongs";
import { pruneLocalSongs } from "./lib/pruneLocal";
import { adoptPublishedReviewed } from "./lib/reviewed";
import { fillBlankTitles } from "./lib/songTitles";
import { withWrittenYears } from "./lib/yearsWritten";
import { withoutDeleted } from "./lib/deletedSongs";
import { recordSetlistUsage } from "./lib/songStats";
import { addPickerName } from "./lib/pickerNames";
import {
  emptyDraft,
  loadDraft,
  saveDraft,
  draftToSetlist,
  getCurrentSource,
  setCurrentSource,
} from "./lib/draft";
import { keepShiftsFor, clearShifts } from "./lib/transposeStore";
import "./theme.css";
import "./App.css";

// Built with the app's configured base path (see vite.config.js) so the
// logo resolves correctly under a GitHub Pages /repo-name/ subfolder.
const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

// A setlist someone shared as a link (?set=...). It becomes the Current
// setlist on this device, separate from whatever is being built here.
function getInitialLinkSetlist() {
  const code = new URLSearchParams(window.location.search).get("set");
  if (code) {
    const decoded = decodeSetlist(code);
    if (decoded) {
      rememberSetlist(decoded);
      setCurrentSource("link");
      return decoded;
    }
  }
  return getRememberedSetlist();
}

// Which bottom-nav tab is lit for a given screen. Add Song and Edit Song
// are reached from the Library, so they count as Library.
function navActiveFor(mode, view_from) {
  if (mode === "edit-song") return view_from === "history" ? "history" : "library";
  if (mode === "editor") return "library";
  if (mode === "view") return "current";
  return mode;
}

// Drop this device's saved copies of anything already published.
pruneLocalSongs(sampleSongs);
adoptPublishedReviewed();

// Everything in the library that hasn't been deleted (active + retired).
function loadAllSongs() {
  return withWrittenYears(fillBlankTitles(withoutDeleted([...applyOverrides(sampleSongs), ...getAddedSongs()])));
}

export default function App() {
  const [allSongs, setAllSongs] = useState(loadAllSongs);
  const refreshSongs = useCallback(() => setAllSongs(loadAllSongs()), []);
  // Retired songs stay out of the setlist pickers.
  const songs = useMemo(() => allSongs.filter((s) => !s.retired), [allSongs]);
  const songsById = useMemo(() => {
    const map = {};
    allSongs.forEach((s) => (map[s.id] = s));
    return map;
  }, [allSongs]);

  // A small message at the bottom ("Song retired…") that survives moving
  // between screens.
  const [notice, setNotice] = useState(null);
  const noticeTimer = useRef(null);
  const notify = useCallback((kind, text) => {
    setNotice({ kind, text });
    clearTimeout(noticeTimer.current);
    if (kind !== "saving") {
      noticeTimer.current = setTimeout(() => setNotice(null), 7000);
    }
  }, []);

  const [draft, setDraft] = useState(loadDraft);
  const [linkSetlist] = useState(getInitialLinkSetlist);
  const [source, setSource] = useState(getCurrentSource);

  function updateDraft(patch) {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      saveDraft(next);
      return next;
    });
    setSource("draft");
    setCurrentSource("draft");
  }

  // When a song is retired or deleted, take it out of the setlist being built.
  function dropFromDraft(songId) {
    const choices = { ...draft.choices };
    let hit = false;
    Object.keys(choices).forEach((k) => {
      if (choices[k] === songId) {
        delete choices[k];
        hit = true;
      }
    });
    if (hit) {
      const next = { ...draft, choices };
      saveDraft(next);
      setDraft(next);
    }
  }

  function handleClearDraft() {
    clearShifts();
    const fresh = emptyDraft();
    saveDraft(fresh);
    setDraft(fresh);
  }

  const showingLink = source === "link" && linkSetlist;
  const currentSetlist = useMemo(
    () => (showingLink ? linkSetlist : draftToSetlist(draft)),
    [showingLink, linkSetlist, draft]
  );
  const hasCurrentSongs = (currentSetlist.slots || []).some((s) => s.songId);

  const [view, setView] = useState(() => ({ mode: hasCurrentSongs ? "view" : "picker" }));

  function handleGenerate() {
    const setlist = draftToSetlist(draft);
    addPickerName(draft.pickedBy);
    keepShiftsFor(setlist.songIds || []);
    const ts = recordSetlistUsage(setlist, draft.historyTs);
    updateDraft({ historyTs: ts });
    setView({ mode: "view" });
  }

  function handleNavigate(tabId) {
    setView({ mode: tabId === "current" ? "view" : tabId });
  }

  const showHeader = view.mode !== "view";

  return (
    <div className="app-shell">
      {showHeader && (
        <header className="brand-header">
          <img src={LOGO_SRC} className="logo" alt="Ogden Potter's House logo" />
          <span className="brand-title">Zamar Setlist</span>
        </header>
      )}

      <main className="app-main">
        {view.mode === "picker" && (
          <SetlistPicker
            songs={songs}
            draft={draft}
            onDraftChange={updateDraft}
            onGenerate={handleGenerate}
            onClear={handleClearDraft}
          />
        )}
        {view.mode === "view" && (
          <SetlistViewer
            setlist={currentSetlist}
            songsById={songsById}
            onEdit={showingLink ? undefined : () => setView({ mode: "picker" })}
            onBuild={() => setView({ mode: "picker" })}
          />
        )}
        {view.mode === "history" && (
          <History
            songs={allSongs}
            onEditSong={(songId) => setView({ mode: "edit-song", songId, from: "history" })}
          />
        )}
        {view.mode === "library" && (
          <SongLibrary
            songs={allSongs}
            onChange={refreshSongs}
            onNotify={notify}
            onDropFromDraft={dropFromDraft}
            onAddSong={() => setView({ mode: "editor" })}
            onEditSong={(songId) => setView({ mode: "edit-song", songId })}
          />
        )}
        {view.mode === "editor" && (
          <SongEditor
            songs={allSongs}
            onChange={refreshSongs}
            onBack={() => setView({ mode: "library" })}
          />
        )}
        {view.mode === "edit-song" && songsById[view.songId] && (
          <EditSong
            song={songsById[view.songId]}
            songs={allSongs}
            onChange={refreshSongs}
            onNotify={notify}
            onDropFromDraft={dropFromDraft}
            backLabel={view.from === "history" ? "History" : "Library"}
            onBack={() => setView({ mode: view.from === "history" ? "history" : "library" })}
          />
        )}
      </main>

      {notice && (
        <div className={"app-notice app-notice-" + notice.kind} role="status" onClick={() => setNotice(null)}>
          {notice.text}
        </div>
      )}

      <BottomNav active={navActiveFor(view.mode, view.from)} onNavigate={handleNavigate} />
    </div>
  );
}
