import { useState } from "react";
import "./Ring.css";

// A donut chart drawn with SVG. Segments grow around the ring one after
// another (about 2 seconds in all). Tap a segment, or a row in the legend,
// to highlight it -- the middle of the ring then shows that segment.
const R = 74;
const C = 2 * Math.PI * R;
const GAP = 3; // thin space between segments

export default function Ring({ segments, centerBig, centerSmall, track }) {
  const [active, setActive] = useState(null);
  const total = segments.reduce((n, s) => n + s.value, 0);
  let offset = 0;
  const drawn = segments.map((s, i) => {
    const frac = total ? s.value / total : 0;
    const len = Math.max(frac * C - (segments.length > 1 ? GAP : 0), 0);
    const seg = { ...s, i, len, rot: (offset / C) * 360 - 90, frac, delay: (offset / C) * 1.3 };
    offset += frac * C;
    return seg;
  });
  const act = active != null ? drawn[active] : null;

  return (
    <div className="ring-wrap">
      <svg className="ring-svg" viewBox="0 0 200 200" role="img" aria-label={centerSmall}>
        <circle className="ring-track" cx="100" cy="100" r={R} style={track ? { stroke: track } : undefined} />
        {drawn.map((s) => (
          <circle
            key={s.key}
            className={"ring-seg" + (act && act.i !== s.i ? " ring-seg-dim" : "")}
            cx="100"
            cy="100"
            r={R}
            style={{
              stroke: s.color,
              "--len": s.len,
              "--c": C,
              "--d": s.delay + "s",
              transform: `rotate(${s.rot}deg)`,
            }}
            onClick={() => setActive(active === s.i ? null : s.i)}
          />
        ))}
      </svg>
      <div className="ring-center">
        <div className="ring-big">{act ? Math.round(act.frac * 100) + "%" : centerBig}</div>
        <div className="ring-small">{act ? act.label : centerSmall}</div>
      </div>
      <ul className="ring-legend">
        {drawn.map((s) => (
          <li
            key={s.key}
            className={"ring-legend-row" + (act && act.i !== s.i ? " ring-legend-dim" : "")}
            onClick={() => setActive(active === s.i ? null : s.i)}
          >
            <span className="ring-dot" style={{ background: s.color }} />
            <span className="ring-legend-label">{s.label}</span>
            <span className="ring-legend-val">
              {s.value} <em>{Math.round(s.frac * 100)}%</em>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
