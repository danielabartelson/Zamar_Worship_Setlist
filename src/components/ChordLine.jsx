import { parseChordLine } from "../lib/chordpro";
import { transposeChord } from "../lib/transpose";

// Splits a chord-token's text into one span per word (word + its trailing
// whitespace), so long chord-free runs of lyrics wrap normally at every
// word boundary instead of overflowing as one rigid unrapped block. Any
// leading whitespace (rare -- most spacing is encoded as trailing space
// on the previous token) gets folded into the first word so no text is
// ever silently dropped.
function splitWords(text) {
  const leadingWs = text.match(/^\s+/);
  const rest = leadingWs ? text.slice(leadingWs[0].length) : text;
  const words = rest.match(/\S+\s*/g) || [];
  if (leadingWs) {
    if (words.length > 0) words[0] = leadingWs[0] + words[0];
    else words.push(leadingWs[0]);
  }
  if (words.length === 0) words.push(text || " ");
  return words;
}

export default function ChordLine({ line, index, showChords = true, shift = 0, flats = false }) {
  // index is only given on the live song screen: each line slides in a
  // moment after the one above it (the first ~20 lines; the rest are
  // already on screen by then).
  const anim =
    index === undefined
      ? {}
      : { className: " line-in", style: { "--i": Math.min(index, 20) } };
  if (!line.trim()) {
    return <div className="chord-line chord-line-blank">&nbsp;</div>;
  }
  const tokens = parseChordLine(line);
  // Chords turned off (for singers): lines that are only chords vanish.
  if (!showChords && tokens.every((t) => !(t.text || "").trim())) return null;
  return (
    <div className={"chord-line" + (anim.className || "")} style={anim.style}>
      {tokens.map((t, i) => {
        const words = splitWords(t.text || " ");
        return words.map((word, j) => {
          const chord = j === 0 ? t.chord : null;
          const isInstrumental = j === 0 && Boolean(t.chord) && !t.text.trim();
          if (!showChords && isInstrumental) return null;
          return (
            <span
              className={"chord-token" + (isInstrumental ? " chord-token-gap" : "")}
              key={`${i}-${j}`}
            >
              {showChords && (
                <span className="chord-label">{chord ? transposeChord(chord, shift, flats) : " "}</span>
              )}
              <span className="chord-text">{word}</span>
            </span>
          );
        });
      })}
    </div>
  );
}
