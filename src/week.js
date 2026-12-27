function toDate(weekStart) {
  const [y, m, d] = String(weekStart).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

// Monday (UTC) of the week containing the given date. Defaults to today.
function mondayOf(input = new Date()) {
  const date = input instanceof Date ? input : toDate(input);
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysSinceMonday = (utc.getUTCDay() + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - daysSinceMonday);
  return isoDate(utc);
}

function addDays(weekStart, amount) {
  const date = toDate(weekStart);
  date.setUTCDate(date.getUTCDate() + amount);
  return isoDate(date);
}

// The academy operates in Bangalore, so week boundaries follow Asia/Kolkata.
function localNow() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type).value;
  return { date: `${value('year')}-${value('month')}-${value('day')}`, weekday: value('weekday') };
}

function currentWeek() {
  return mondayOf(localNow().date);
}

function isMonday(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const date = toDate(value);
  return !Number.isNaN(date.getTime()) && date.getUTCDay() === 1 && isoDate(date) === value;
}

function weekRange(weekStart) {
  return { start: weekStart, end: addDays(weekStart, 6) };
}

function formatRange(weekStart) {
  const { start, end } = weekRange(weekStart);
  const fmt = (value, withYear) =>
    new Date(value + 'T00:00:00Z').toLocaleDateString('en-IN', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
      ...(withYear ? { year: 'numeric' } : {}),
    });
  const startParts = fmt(start, false).split(' ');
  return `${startParts[0]} – ${fmt(end, true)}`;
}

function formatDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(String(value).replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
}

function isSundayNow() {
  return localNow().weekday === 'Sun';
}

// Standard competition ranking: 1, 2, 2, 4.
function withRanks(rows) {
  let previousScore = null;
  let previousRank = 0;
  rows.forEach((row, index) => {
    if (row.score !== previousScore) {
      previousRank = index + 1;
      previousScore = row.score;
    }
    row.rank = previousRank;
  });
  return rows;
}

module.exports = {
  toDate,
  mondayOf,
  addDays,
  currentWeek,
  isMonday,
  weekRange,
  formatRange,
  formatDate,
  isSundayNow,
  withRanks,
};
