// A few songs ended up saved with a blank title (for example, if the Title
// box was cleared before saving). Their id still holds the original name,
// so use it to show a readable title instead of an empty row.
export function titleFromId(id) {
  return (id || "untitled")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function fillBlankTitles(songs) {
  return songs.map((s) =>
    s.title && s.title.trim() ? s : { ...s, title: titleFromId(s.id) }
  );
}
