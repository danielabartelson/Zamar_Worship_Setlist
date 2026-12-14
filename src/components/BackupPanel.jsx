import { useRef, useState } from "react";
import { backupFileName, buildBackup, inspectBackup, restoreBackup } from "../lib/backup";
import "./BackupPanel.css";

// "Save a backup" + "Restore from a backup" -- reached from the History page.
export default function BackupPanel({ onClose }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(null); // a checked backup waiting for "Restore"
  const [pasted, setPasted] = useState("");
  const fileRef = useRef(null);

  async function handleSave() {
    const text = JSON.stringify(buildBackup(), null, 2);
    const name = backupFileName();
    const file = new File([text], name, { type: "application/json" });

    // On phones/tablets this opens the share sheet (Save to Files, AirDrop,
    // email, Messages...). Elsewhere it downloads the file.
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Zamar Setlist backup" });
        setMessage("Backup ready — save it somewhere safe.");
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setMessage("Backup downloaded.");
  }

  async function handleCopy() {
    const text = JSON.stringify(buildBackup());
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Backup copied. Paste it into a note or message to yourself.");
    } catch (e) {
      setMessage("Couldn't copy automatically — use “Save backup file” instead.");
    }
  }

  function check(text) {
    const result = inspectBackup(text);
    if (!result.ok) {
      setPending(null);
      setMessage(result.error);
      return;
    }
    setMessage("");
    setPending(result);
  }

  async function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    check(await file.text());
    e.target.value = "";
  }

  function handleRestore() {
    restoreBackup(pending.parsed);
    // Reload so every page picks up the restored information.
    window.location.reload();
  }

  return (
    <div className="backup-panel">
      <div className="backup-top">
        <h2 className="backup-title">Backup &amp; Restore</h2>
        <button className="link-btn" onClick={onClose}>
          Done
        </button>
      </div>

      <p className="backup-help">
        Saves your setlist history, the setlist in progress, and any song
        changes that haven't been published. Use it to move everything to a
        new phone or tablet. (Songs published for everyone are already safe on
        GitHub, and your publishing token isn't included.)
      </p>

      <div className="backup-section">
        <h3>Save</h3>
        <button onClick={handleSave}>Save backup file</button>
        <button className="link-btn" onClick={handleCopy}>
          Copy backup as text instead
        </button>
      </div>

      <div className="backup-section">
        <h3>Restore</h3>
        <button onClick={() => fileRef.current && fileRef.current.click()}>Choose backup file…</button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFile}
          hidden
        />
        <textarea
          className="backup-paste"
          rows={3}
          placeholder="…or paste backup text here"
          value={pasted}
          onChange={(e) => {
            setPasted(e.target.value);
            if (e.target.value.trim()) check(e.target.value);
          }}
        />
      </div>

      {pending && (
        <div className="backup-found">
          <strong>Backup found</strong>
          {pending.summary.savedOn && <span> (saved {pending.summary.savedOn})</span>}
          <p>
            {pending.summary.setlists} setlists · {pending.summary.plays} song plays
            {pending.summary.hasDraft ? " · a setlist in progress" : ""}
            {pending.summary.songChanges ? ` · ${pending.summary.songChanges} unpublished song changes` : ""}
          </p>
          <p className="backup-help">
            This adds to what's on this device — nothing here is erased.
          </p>
          <button onClick={handleRestore}>Restore this backup</button>
        </div>
      )}

      {message && <p className="backup-message">{message}</p>}
    </div>
  );
}
