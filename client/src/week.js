function addDays(weekStart, amount) {
  const [y, m, d] = String(weekStart).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function formatRange(weekStart) {
  if (!weekStart) return '';
  const end = addDays(weekStart, 6);
  const fmt = (value, withYear) =>
    new Date(value + 'T00:00:00Z').toLocaleDateString('en-IN', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
      ...(withYear ? { year: 'numeric' } : {}),
    });
  const startParts = fmt(weekStart, false).split(' ');
  return `${startParts[0]} – ${fmt(end, true)}`;
}

export function formatDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(String(value).replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
}
