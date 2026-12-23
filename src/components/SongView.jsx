import { useLayoutEffect, useRef, useState } from "react";
import ChordLine from "./ChordLine";
import { songUsesFlats } from "../lib/transpose";
import "./SongView.css";

// Lyrics/chords try to fill the screen at a large, comfortable size, and
// only shrink when a song is too long to fit without scrolling. We try
// FIT_MAX first (most songs should just use it), and only if the whole
// song doesn't fit at that size, binary-search down toward FIT_MIN for
// the largest size that still fits with no scrolling. If it still
// doesn't fit even at FIT_MIN, we stop there and let it scroll a little
// rather than shrinking further.
const FIT_MAX = 24;
const FIT_MIN = 13;
const FIT_ITERATIONS = 18;

function useFitToContainer(deps) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [fit, setFit] = useState({ size: FIT_MAX, hitFloor: false });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    function measure() {
      inner.style.setProperty("--body-size", FIT_MAX + "px");
      if (inner.scrollHeight <= outer.clientHeight) {
        setFit({ size: FIT_MAX, hitFloor: false });
        return;
      }

      let lo = FIT_MIN;
      let hi = FIT_MAX;
      let best = FIT_MIN;
      for (let i = 0; i < FIT_ITERATIONS; i++) {
        const mid = (lo + hi) / 2;
        inner.style.setProperty("--body-size", mid + "px");
        if (inner.scrollHeight <= outer.clientHeight) {
          best = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }

      inner.style.setProperty("--body-size", best + "px");
      const hitFloor = best <= FIT_MIN + 0.05 && inner.scrollHeight > outer.clientHeight;
      setFit({ size: best, hitFloor });
    }

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { outerRef, innerRef, fit };
}

// Swiping between songs is handled by the pager in SetlistViewer (native
// scroll-snap), so this component only needs to report taps.
export default function SongView({ song, revealed, onTapBody, animate, showChords = true }) {
  // The key only changes on the song's Edit page (Default key), so it can't be
  // bumped by accident while playing. Here we just show that saved key.
  const total = (song && song.defaultShift) || 0;
  const { outerRef, innerRef } = useFitToContainer([song && song.id, showChords, total]);
  if (!song) return null;

  return (
    <div className="song-view" ref={outerRef}>
      <div
        className="song-view-inner"
        ref={innerRef}
        style={revealed ? { paddingTop: 54 } : undefined}
        onClick={onTapBody}
      >
        <div className={"song-view-header" + (animate ? " song-view-header-anim" : "")}>
          <div className="song-view-title">{song.title}</div>
        </div>
        <div className="song-body">
          {song.lines.map((line, i) => (
            <ChordLine key={i} line={line.text} index={animate ? i : undefined} showChords={showChords} shift={total} flats={songUsesFlats(song, total)} />
          ))}
        </div>
      </div>
    </div>
  );
}
