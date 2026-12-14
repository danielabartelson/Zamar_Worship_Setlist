// Moving a song up or down by half steps: every chord changes, and so does
// the key shown above the song.
const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const INDEX = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

const NOTE = /^([A-G][#b]?)(.*)$/;

function shiftNote(note, n, flats) {
  const i = INDEX[note];
  if (i === undefined) return note;
  return (flats ? FLAT : SHARP)[(((i + n) % 12) + 12) % 12];
}

// Keys that are normally written with flats rather than sharps.
const FLAT_MAJOR = new Set(["F", "Bb", "Eb", "Ab", "Db"]); // F# (not Gb) for the six-sharp key
const FLAT_MINOR = new Set(["D", "G", "C", "F", "Bb", "Eb"]);

// Should the new key be spelled with flats (Bb, Eb...) or sharps (F#, C#...)?
export function usesFlats(keyName) {
  const m = NOTE.exec(keyName || "");
  if (!m) return false;
  const minor = /^m(?!aj)/.test(m[2]);
  return (minor ? FLAT_MINOR : FLAT_MAJOR).has(m[1]);
}

export function transposeChord(chord, n, flats) {
  if (!n || !chord) return chord;
  const [main, bass] = chord.split("/");
  const m = NOTE.exec(main);
  if (!m) return chord; // things like "N.C." or "x2" stay as they are
  let out = shiftNote(m[1], n, flats) + m[2];
  if (bass !== undefined) {
    const b = NOTE.exec(bass);
    out += "/" + (b ? shiftNote(b[1], n, flats) + b[2] : bass);
  }
  return out;
}

// The key name after moving by n half steps ("G" + 10 -> "F").
export function transposeKey(keyName, n) {
  if (!keyName) return "";
  const m = NOTE.exec(keyName);
  if (!m) return keyName;
  if (!n) return keyName;
  // Decide spelling from where the key lands.
  const sharpTry = shiftNote(m[1], n, false) + m[2];
  const flats = usesFlats(sharpTry) || usesFlats(shiftNote(m[1], n, true) + m[2]);
  return shiftNote(m[1], n, flats) + m[2];
}

// If the song has no key listed, guess the spelling from its own chords.
export function songUsesFlats(song, n) {
  if (song && song.key) return usesFlats(transposeKey(song.key, n));
  const text = (song && song.lines ? song.lines : []).map((l) => l.text).join(" ");
  return /\[[A-G]b/.test(text);
}

// What to show for a song moved by n half steps: its new key when it has one,
// otherwise a plain "+2" / "-3" (or "Key" when not moved).
export function keyLabel(song, n) {
  if (song && song.key) return transposeKey(song.key, n);
  if (!n) return "Key";
  const v = ((((n % 12) + 12) % 12) + 6) % 12 - 6;
  return v > 0 ? "+" + v : v < 0 ? "−" + -v : "Key";
}
