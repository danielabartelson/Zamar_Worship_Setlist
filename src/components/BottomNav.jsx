import "./BottomNav.css";

// Small inline line-icons (stroke = currentColor) so each tab is colored
// purely through CSS depending on active/inactive state.
const ICONS = {
  setlist: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path className="ic-s" style={{ "--k": 0 }} pathLength="1" d="M8 6h12" />
      <path className="ic-s" style={{ "--k": 1 }} pathLength="1" d="M8 12h12" />
      <path className="ic-s" style={{ "--k": 2 }} pathLength="1" d="M8 18h12" />
      <circle className="ic-dot" style={{ "--k": 0 }} cx="4" cy="6" r="1.4" fill="currentColor" stroke="none" />
      <circle className="ic-dot" style={{ "--k": 1 }} cx="4" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle className="ic-dot" style={{ "--k": 2 }} cx="4" cy="18" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  ),
  library: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path className="ic-s" style={{ "--k": 0 }} pathLength="1" d="M11 20H5.5A1.5 1.5 0 0 1 4 18.5v-13C4 4.7 4.7 4 5.5 4H11v16Z" />
      <path className="ic-s" style={{ "--k": 1 }} pathLength="1" d="M13 20h5.5a1.5 1.5 0 0 0 1.5-1.5v-13c0-.8-.7-1.5-1.5-1.5H13v16Z" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path className="ic-s" style={{ "--k": 0 }} pathLength="1" d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path className="ic-s" style={{ "--k": 2 }} pathLength="1" d="M3 4.5v4h4" />
      <path className="ic-s" style={{ "--k": 3 }} pathLength="1" d="M12 7.5V12l3 2" />
    </svg>
  ),
  current: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path className="ic-s" style={{ "--k": 0 }} pathLength="1" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12Z" />
      <circle className="ic-s" style={{ "--k": 3 }} pathLength="1" cx="12" cy="12" r="3" />
    </svg>
  ),
};

const TABS = [
  { id: "picker", label: "Setlist", icon: "setlist" },
  { id: "library", label: "Library", icon: "library" },
  { id: "history", label: "History", icon: "history" },
  { id: "current", label: "Current", icon: "current" },
];

export default function BottomNav({ active, onNavigate }) {
  return (
    <nav className="bottom-nav">
      {TABS.map((tab, i) => (
        <button
          key={tab.id}
          style={{ "--n": i }}
          className={"bottom-nav-btn" + (active === tab.id ? " bottom-nav-btn-active" : "")}
          onClick={() => onNavigate(tab.id)}
        >
          <span className="bottom-nav-icon">{ICONS[tab.icon]}</span>
          <span className="bottom-nav-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
