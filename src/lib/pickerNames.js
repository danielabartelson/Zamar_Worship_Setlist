// The people who pick setlists. A name typed once is remembered on this
// device, so next time it can just be tapped.
const KEY = "arw-worship-picker-names";

export function getPickerNames() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (e) {
    /* ignore storage errors */
  }
}

export function addPickerName(name) {
  const n = (name || "").trim();
  if (!n) return getPickerNames();
  const list = getPickerNames();
  if (!list.some((x) => x.toLowerCase() === n.toLowerCase())) {
    list.push(n);
    list.sort((a, b) => a.localeCompare(b));
    save(list);
  }
  return list;
}

// Only forgets the suggestion -- setlists already saved keep the name.
export function removePickerName(name) {
  const list = getPickerNames().filter((x) => x !== name);
  save(list);
  return list;
}
