import { useMemo, useState } from "react";
import SongView from "./SongView";
import PublishSetup from "./PublishSetup";
import YearSelect from "./YearSelect";
import { normYear } from "../lib/songYears";
import { keyLabel } from "../lib/transpose";
import { normWritten } from "../lib/yearsWritten";
import { linesToText, textToLines } from "../lib/songLines";
import { setOverride, clearOverride } from "../lib/songOverrides";
import { getSyncSettings, saveSyncSettings, syncSongsToGitHub } from "../lib/syncSongs";
import { setRetired, deleteSong, resultText } from "../lib/songActions";
import "./EditSong.css";

export default function EditSong({ song, songs, onChange, onBack, onNotify, onDropFromDraft, backLabel = "Library" }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(song.title || "");
  const [yearAdded, setYearAdded] = useState(() => normYear(song.yearAdded));
  const [yearWritten, setYearWritten] = useState(() => (normWritten(song.yearWritten) == null ? "" : String(song.yearWritten)));
  const [defaultShift, setDefaultShift] = useState(() => song.defaultShift || 0);
  const [text, setText] = useState(() => linesToText(song.lines));
  const [settings, setSettings] = useState(getSyncSettings);
  const [syncState, setSyncState] = useState(null);
  const [syncError, setSyncError] = useState("");

  const previewSong = useMemo(() => {
    const lines = textToLines(text);
    return {
      id: "preview",
      title: title || "Untitled Song",
      tempo: song.tempo,
      key: song.key,
      defaultShift,
      lines: lines.length ? lines : [{ text: "" }],
    };
  }, [text, title, song.tempo, song.key, defaultShift]);

  const stepDefault = (d) => setDefaultShift((v) => ((((v + d) % 12) + 12 + 6) % 12) - 6);

  async function handleSave() {
    if (!title.trim()) return;
    const patch = { title, lines: textToLines(text), yearAdded, defaultShift, yearWritten: normWritten(yearWritten) };
    setOverride(song.id, patch);
    onChange();

    if (!settings.token.trim()) {
      setSyncState("local");
      return;
    }
    saveSyncSettings(settings);
    setSyncState("saving");
    const updated = songs.map((s) => (s.id === song.id ? { ...s, ...patch } : s));
    const result = await syncSongsToGitHub(updated, settings, `Edit song: ${title}`);
    if (result.ok) setSyncState("synced");
    else {
      setSyncState("error");
      setSyncError(result.error);
    }
  }

  async function handleRetireToggle() {
    const retire = !song.retired;
    if (retire) onDropFromDraft(song.id);
    onNotify("saving", retire ? "Retiring…" : "Restoring…");
    const run = setRetired(song, retire, songs);
    onChange();
    onBack();
    const r = resultText(retire ? "retire" : "restore", song.title, await run);
    onNotify(r.kind, r.text);
  }

  async function handleDelete() {
    onDropFromDraft(song.id);
    onNotify("saving", "Deleting…");
    const run = deleteSong(song, songs);
    onChange();
    onBack();
    const r = resultText("delete", song.title, await run);
    onNotify(r.kind, r.text);
  }

  function handleReset() {
    clearOverride(song.id);
    onChange();
    onBack();
  }

  return (
    <div className="edit-song">
      <button className="link-btn editor-back" onClick={onBack}>
        ‹ {backLabel}
      </button>
      <h1 className="editor-heading">Edit Song</h1>

      <div className="editor-fields">
        <div className="song-picker-field">
          <label className="picker-field-label">Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
      </div>

      <div className="edit-meta-row">
        <div className="song-picker-field">
          <label className="picker-field-label">Year added</label>
          <YearSelect value={yearAdded} onChange={setYearAdded} />
        </div>
        <div className="song-picker-field">
          <label className="picker-field-label">Year written</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            className="year-written-input"
            placeholder="Not set"
            value={yearWritten}
            onChange={(e) => setYearWritten(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>
        <div className="song-picker-field">
          <label className="picker-field-label">Default key</label>
          <div className="default-key">
            <button className="default-key-step" aria-label="Down a half step" onClick={() => stepDefault(-1)}>
              −
            </button>
            <span className={"default-key-name" + (defaultShift ? " default-key-moved" : "")}>
              {keyLabel(song, defaultShift)}
            </span>
            <button className="default-key-step" aria-label="Up a half step" onClick={() => stepDefault(1)}>
              +
            </button>
          </div>
        </div>
      </div>
      <p className="default-key-help">
        Year written is only used on the Charts page. Default key is the key this song opens in on the setlist
        screen; the chords below stay as written{song.key ? ` (${song.key})` : ""}.
        {defaultShift !== 0 && (
          <>
            {" "}
            <button className="link-btn default-key-reset" onClick={() => setDefaultShift(0)}>
              Back to {song.key || "original"}
            </button>
          </>
        )}
      </p>

      <textarea
        className="editor-draft-textarea"
        rows={14}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <div className="editor-preview-box">
        <SongView song={previewSong} />
      </div>

      <PublishSetup settings={settings} onChange={setSettings} />

      <div className="edit-song-actions">
        <button className="save-btn" onClick={handleSave} disabled={!title.trim()}>
          {syncState === "saving" ? "Saving…" : "Save Changes"}
        </button>
        <button className="link-btn reset-link" onClick={handleReset}>
          Reset to Original
        </button>
      </div>

      <div className="manage-song">
        <h2 className="manage-heading">Manage this song</h2>
        <p className="manage-help">
          {song.retired
            ? "This song is retired — it's hidden from the setlist pickers."
            : "Retire hides a song from the setlist pickers but keeps it in a Retired list you can restore from. Delete removes it for good."}
        </p>
        <div className="manage-buttons">
          <button className="manage-btn" onClick={handleRetireToggle}>
            {song.retired ? "Restore to library" : "Retire song"}
          </button>
          {!confirmDelete && (
            <button className="manage-btn manage-btn-danger" onClick={() => setConfirmDelete(true)}>
              Delete song…
            </button>
          )}
        </div>
        {confirmDelete && (
          <div className="manage-confirm">
            <p>
              Delete <strong>{song.title}</strong> for good? It's removed from the library
              {getSyncSettings().token.trim() ? " for everyone" : " on this device"} and can't be
              undone. Past setlists in History keep its name.
            </p>
            <div className="manage-buttons">
              <button className="manage-btn manage-btn-danger-solid" onClick={handleDelete}>
                Yes, delete it
              </button>
              <button className="manage-btn" onClick={() => setConfirmDelete(false)}>
                Keep it
              </button>
            </div>
          </div>
        )}
      </div>

      {syncState === "synced" && (
        <p className="sync-status sync-status-ok">
          Saved and published — everyone gets it in about 1–2 minutes.
        </p>
      )}
      {syncState === "local" && <p className="sync-status sync-status-ok">Saved on this device.</p>}
      {syncState === "error" && <p className="sync-status sync-status-error">{syncError}</p>}
    </div>
  );
}
