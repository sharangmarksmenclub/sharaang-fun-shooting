const db = require('./db');
const week = require('./week');

function allLocations() {
  return db.prepare('SELECT id, name, area, address, maps_url FROM locations ORDER BY name, area').all();
}

function boardFor(weekStart) {
  const rows = db.prepare(`
    SELECT p.id AS participant_id,
           p.name,
           l.id AS location_id,
           l.name AS location,
           l.area,
           s.score,
           s.shots,
           s.recorded_at
    FROM scores s
    JOIN participants p ON p.id = s.participant_id
    JOIN locations l ON l.id = p.location_id
    WHERE s.week_start = ?
    ORDER BY s.score DESC, p.name ASC, s.recorded_at ASC
  `).all(weekStart);

  const ranked = week.withRanks(rows);
  const locations = allLocations();

  const byLocation = locations.map((location) => {
    const locationRows = ranked.filter((row) => row.location_id === location.id);
    return {
      id: location.id,
      name: location.name,
      area: location.area,
      maps_url: location.maps_url,
      total: locationRows.length,
      rows: locationRows.slice(0, 10),
    };
  });

  return {
    weekStart,
    overall: ranked.slice(0, 10),
    total: ranked.length,
    byLocation,
  };
}

function publishWeek(weekStart) {
  const board = boardFor(weekStart);
  db.prepare(`
    INSERT INTO publications (week_start, published_at, total_participants, data)
    VALUES (?, datetime('now'), ?, ?)
    ON CONFLICT(week_start) DO UPDATE SET
      published_at = excluded.published_at,
      total_participants = excluded.total_participants,
      data = excluded.data
  `).run(
    weekStart,
    board.total,
    JSON.stringify({ overall: board.overall, byLocation: board.byLocation, total: board.total })
  );
}

function archivedBoard(weekStart) {
  const row = db.prepare('SELECT * FROM publications WHERE week_start = ?').get(weekStart);
  if (!row) return null;
  const data = JSON.parse(row.data);
  return {
    weekStart,
    overall: data.overall || [],
    byLocation: data.byLocation || [],
    total: data.total || row.total_participants,
    publishedAt: row.published_at,
  };
}

function publishedWeeks() {
  return db.prepare(`
    SELECT week_start, published_at, total_participants
    FROM publications ORDER BY week_start DESC
  `).all();
}

// Snapshot every finished week, and refresh the current week on Sundays.
function runPublishJob() {
  const current = week.currentWeek();
  const finished = db.prepare(`
    SELECT DISTINCT week_start FROM scores WHERE week_start < ? ORDER BY week_start
  `).all(current);
  for (const row of finished) {
    if (!db.prepare('SELECT 1 FROM publications WHERE week_start = ?').get(row.week_start)) {
      publishWeek(row.week_start);
    }
  }
  if (week.isSundayNow()) publishWeek(current);
}

module.exports = {
  allLocations,
  boardFor,
  publishWeek,
  archivedBoard,
  publishedWeeks,
  runPublishJob,
};
