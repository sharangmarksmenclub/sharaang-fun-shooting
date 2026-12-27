const db = require('./db');
const week = require('./week');

async function allLocations() {
  return db.all('SELECT id, name, area, address, maps_url FROM locations ORDER BY name, area');
}

async function boardFor(weekStart) {
  const rows = await db.all(`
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
  `, [weekStart]);

  const ranked = week.withRanks(rows);
  const locations = await allLocations();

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

async function publishWeek(weekStart) {
  const board = await boardFor(weekStart);
  await db.run(`
    INSERT INTO publications (week_start, published_at, total_participants, data)
    VALUES (?, datetime('now'), ?, ?)
    ON CONFLICT(week_start) DO UPDATE SET
      published_at = excluded.published_at,
      total_participants = excluded.total_participants,
      data = excluded.data
  `, [
    weekStart,
    board.total,
    JSON.stringify({ overall: board.overall, byLocation: board.byLocation, total: board.total }),
  ]);
}

async function archivedBoard(weekStart) {
  const row = await db.get('SELECT * FROM publications WHERE week_start = ?', [weekStart]);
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

async function publishedWeeks() {
  return db.all(`
    SELECT week_start, published_at, total_participants
    FROM publications ORDER BY week_start DESC
  `);
}

// Snapshot every finished week, and refresh the current week on Sundays.
async function runPublishJob() {
  const current = week.currentWeek();
  const finished = await db.all(`
    SELECT DISTINCT week_start FROM scores WHERE week_start < ? ORDER BY week_start
  `, [current]);
  for (const row of finished) {
    const exists = await db.get('SELECT 1 FROM publications WHERE week_start = ?', [row.week_start]);
    if (!exists) {
      await publishWeek(row.week_start);
    }
  }
  if (week.isSundayNow()) await publishWeek(current);
}

module.exports = {
  allLocations,
  boardFor,
  publishWeek,
  archivedBoard,
  publishedWeeks,
  runPublishJob,
};
