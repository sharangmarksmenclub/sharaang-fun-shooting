// Range names usually include the area (e.g. "Sharaang Marksmen Club – HSR Layout"),
// so only show the area separately when the name doesn't already mention it.

function mentionsArea(name, area) {
  return String(name || '').toLowerCase().includes(String(area || '').trim().toLowerCase());
}

// "Name · Area" for inline spots (tables, podiums), skipping a repeated area.
export function locationLabel(name, area) {
  const cleanName = String(name || '').trim();
  const cleanArea = String(area || '').trim();
  if (!cleanArea || mentionsArea(cleanName, cleanArea)) return cleanName || cleanArea;
  return cleanName ? `${cleanName} · ${cleanArea}` : cleanArea;
}

// The area on its own, only when it isn't already part of the range name.
export function extraArea(name, area) {
  const cleanArea = String(area || '').trim();
  if (!cleanArea || mentionsArea(name, cleanArea)) return '';
  return cleanArea;
}
