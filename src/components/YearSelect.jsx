import { YEAR_OPTIONS, normYear } from "../lib/songYears";
import "./YearSelect.css";

// A small, plain drop-down for "Year added". On a phone it opens the
// phone's own spinning picker.
export default function YearSelect({ value, onChange }) {
  const v = normYear(value);
  return (
    <select
      className="year-select"
      value={v == null ? "" : String(v)}
      onChange={(e) => onChange(normYear(e.target.value))}
    >
      {YEAR_OPTIONS.map((o) => (
        <option key={String(o.value)} value={o.value == null ? "" : String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
