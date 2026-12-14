import { useEffect, useRef } from "react";
import { YEAR_OPTIONS, normYear } from "../lib/songYears";
import "./YearWheel.css";

const ITEM = 38; // px height of one row

// A spin dial: flick it up or down and it snaps onto a year. Built from
// plain scrolling (with snap points) so it feels native on phones and tablets.
export default function YearWheel({ value, onChange }) {
  const ref = useRef(null);
  const timer = useRef(null);
  const v = normYear(value);
  const index = Math.max(
    0,
    YEAR_OPTIONS.findIndex((o) => o.value === v)
  );

  // Put the dial on the saved year when it first appears (or the value changes from outside).
  useEffect(() => {
    const el = ref.current;
    if (el && Math.abs(el.scrollTop - index * ITEM) > 1) el.scrollTop = index * ITEM;
  }, [index]);

  function handleScroll() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.min(Math.max(Math.round(el.scrollTop / ITEM), 0), YEAR_OPTIONS.length - 1);
      const next = YEAR_OPTIONS[i].value;
      if (next !== v) onChange(next);
    }, 90);
  }

  return (
    <div className="year-wheel" role="listbox" aria-label="Year added">
      <div className="year-wheel-band" />
      <div className="year-wheel-scroll" ref={ref} onScroll={handleScroll}>
        {YEAR_OPTIONS.map((o, i) => (
          <div
            key={String(o.value)}
            role="option"
            aria-selected={i === index}
            className={"year-wheel-item" + (i === index ? " year-wheel-item-on" : "")}
            onClick={() => ref.current && ref.current.scrollTo({ top: i * ITEM, behavior: "smooth" })}
          >
            {o.label}
          </div>
        ))}
      </div>
    </div>
  );
}
