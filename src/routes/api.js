const express = require('express');
const db = require('../db');
const week = require('../week');
const leaderboard = require('../leaderboard');
const { hashPassword, verifyPassword } = require('../security');
const { login, logout } = require('../auth');

const router = express.Router();

// Express 4 does not forward rejected promises to the error handler on its own.
function ah(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function clean(value) {
  return String(value || '').trim();
}

// Directions links are optional; when given they must be a full http(s) URL.
function cleanMapsUrl(value) {
  const raw = clean(value);
  if (!raw) return '';
  if (raw.length > 600) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return raw;
}

function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

function requireApiRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return fail(res, 401, 'Please log in to continue.');
    }
    return next();
  };
}

function publicUser(user) {
  if (!user) return null;
  return { id: user.id, username: user.username, role: user.role, location_id: user.location_id };
}

/* ---------- Public ---------- */
router.get('/home', ah(async (req, res) => {
  const current = week.currentWeek();
  const [locations, board] = await Promise.all([
    leaderboard.allLocations(),
    leaderboard.boardFor(current),
  ]);
  res.json({
    locations,
    weekStart: current,
    topShooters: board.overall.slice(0, 3),
  });
}));

router.get('/leaderboard', ah(async (req, res) => {
  const current = week.currentWeek();
  const requested = typeof req.query.week === 'string' && week.isMonday(req.query.week)
    ? req.query.week
    : current;
  const isCurrent = requested === current;

  let board;
  let published = false;
  let publishedAt = null;

  if (isCurrent) {
    board = await leaderboard.boardFor(current);
  } else {
    const archived = await leaderboard.archivedBoard(requested);
    if (archived) {
      board = archived;
      published = true;
      publishedAt = archived.publishedAt;
    } else {
      board = await leaderboard.boardFor(requested);
    }
  }

  const archives = await leaderboard.publishedWeeks();

  res.json({
    board,
    weekStart: requested,
    isCurrent,
    published,
    publishedAt,
    archives,
  });
}));

router.get('/chat-info', ah(async (req, res) => {
  const current = week.currentWeek();
  const [board, locations, demo] = await Promise.all([
    leaderboard.boardFor(current),
    leaderboard.allLocations(),
    db.get("SELECT 1 FROM users WHERE username = 'demo' AND role = 'trainer'"),
  ]);
  res.json({
    price: 500,
    shots: 20,
    weekStart: current,
    weekRange: week.formatRange(current),
    locations: locations.map((loc) => ({
      name: loc.name,
      area: loc.area,
      address: loc.address,
      maps_url: loc.maps_url,
    })),
    topShooters: board.overall.slice(0, 3).map((row) => ({
      rank: row.rank,
      name: row.name,
      location: row.location,
      score: row.score,
      shots: row.shots,
    })),
    totalThisWeek: board.total,
    demoAvailable: !!demo,
  });
}));

/* ---------- Auth ---------- */
function loginHandler(role) {
  return ah(async (req, res) => {
    const username = clean(req.body.username).toLowerCase();
    const password = String(req.body.password || '');
    const user = await db.get('SELECT * FROM users WHERE username = ? AND role = ?', [username, role]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return fail(res, 401, 'Invalid username or password.');
    }
    login(res, user);
    return res.json({ user: publicUser(user) });
  });
}

router.post('/auth/admin/login', loginHandler('admin'));
router.post('/auth/trainer/login', loginHandler('trainer'));
router.get('/auth/me', (req, res) => res.json({ user: publicUser(req.user) }));
router.post('/auth/logout', (req, res) => {
  logout(res);
  res.json({ ok: true });
});

/* ---------- Admin ---------- */
router.get('/admin/overview', requireApiRole('admin'), ah(async (req, res) => {
  const current = week.currentWeek();
  const [locations, trainers, participants, thisWeekScores, recent] = await Promise.all([
    db.get('SELECT COUNT(*) AS n FROM locations'),
    db.get("SELECT COUNT(*) AS n FROM users WHERE role = 'trainer'"),
    db.get('SELECT COUNT(*) AS n FROM participants'),
    db.get('SELECT COUNT(*) AS n FROM scores WHERE week_start = ?', [current]),
    db.all(`
      SELECT p.name, p.created_at, l.name AS location
      FROM participants p JOIN locations l ON l.id = p.location_id
      ORDER BY p.created_at DESC, p.id DESC LIMIT 8
    `),
  ]);
  const counts = {
    locations: locations.n,
    trainers: trainers.n,
    participants: participants.n,
    thisWeekScores: thisWeekScores.n,
  };
  res.json({ counts, recent, currentWeek: current });
}));

router.get('/admin/locations', requireApiRole('admin'), ah(async (req, res) => {
  const locations = await db.all(`
    SELECT l.*,
           (SELECT COUNT(*) FROM participants p WHERE p.location_id = l.id) AS participant_count,
           (SELECT u.username FROM users u WHERE u.location_id = l.id AND u.role = 'trainer' LIMIT 1) AS trainer
    FROM locations l ORDER BY l.name, l.area
  `);
  res.json({ locations });
}));

router.post('/admin/locations', requireApiRole('admin'), ah(async (req, res) => {
  const name = clean(req.body.name);
  const area = clean(req.body.area);
  const address = clean(req.body.address);
  const mapsUrl = cleanMapsUrl(req.body.maps_url);
  if (!name) return fail(res, 400, 'Location name is required.');
  if (mapsUrl === null) return fail(res, 400, 'Directions link must be a full URL starting with http:// or https://.');
  await db.run('INSERT INTO locations (name, area, address, maps_url) VALUES (?, ?, ?, ?)', [name, area, address, mapsUrl]);
  return res.status(201).json({ ok: true, message: `Location "${name}" added.` });
}));

router.post('/admin/locations/:id/edit', requireApiRole('admin'), ah(async (req, res) => {
  const id = Number(req.params.id);
  const name = clean(req.body.name);
  const area = clean(req.body.area);
  const address = clean(req.body.address);
  const mapsUrl = cleanMapsUrl(req.body.maps_url);
  if (!name) return fail(res, 400, 'Location name is required.');
  if (mapsUrl === null) return fail(res, 400, 'Directions link must be a full URL starting with http:// or https://.');
  await db.run('UPDATE locations SET name = ?, area = ?, address = ?, maps_url = ? WHERE id = ?', [name, area, address, mapsUrl, id]);
  return res.json({ ok: true, message: 'Location updated.' });
}));

router.post('/admin/locations/:id/delete', requireApiRole('admin'), ah(async (req, res) => {
  const id = Number(req.params.id);
  const location = await db.get('SELECT name FROM locations WHERE id = ?', [id]);
  if (!location) return fail(res, 404, 'Location not found.');
  // Explicit cleanup (same effect as ON DELETE CASCADE / SET NULL) so it also holds
  // on remote databases where foreign-key enforcement may differ.
  await db.batch([
    { sql: 'DELETE FROM scores WHERE participant_id IN (SELECT id FROM participants WHERE location_id = ?)', args: [id] },
    { sql: 'DELETE FROM participants WHERE location_id = ?', args: [id] },
    { sql: 'UPDATE users SET location_id = NULL WHERE location_id = ?', args: [id] },
    { sql: 'DELETE FROM locations WHERE id = ?', args: [id] },
  ]);
  return res.json({ ok: true, message: `Location "${location.name}" and its participants were deleted.` });
}));

router.get('/admin/trainers', requireApiRole('admin'), ah(async (req, res) => {
  const [trainers, availableLocations] = await Promise.all([
    db.all(`
      SELECT u.id, u.username, u.created_at, u.location_id, l.name AS location, l.area
      FROM users u LEFT JOIN locations l ON l.id = u.location_id
      WHERE u.role = 'trainer' ORDER BY l.name, u.username
    `),
    db.all(`
      SELECT l.id, l.name, l.area FROM locations l
      WHERE NOT EXISTS (
        SELECT 1 FROM users u WHERE u.location_id = l.id AND u.role = 'trainer'
      )
      ORDER BY l.name, l.area
    `),
  ]);
  res.json({ trainers, availableLocations });
}));

router.post('/admin/trainers', requireApiRole('admin'), ah(async (req, res) => {
  const username = clean(req.body.username).toLowerCase();
  const password = String(req.body.password || '');
  const locationId = Number(req.body.location_id);

  if (!username || password.length < 6 || !locationId) {
    return fail(res, 400, 'Enter a username, a password of at least 6 characters, and a location.');
  }
  const [existingUser, location, existingTrainer] = await Promise.all([
    db.get('SELECT 1 FROM users WHERE username = ?', [username]),
    db.get('SELECT 1 FROM locations WHERE id = ?', [locationId]),
    db.get("SELECT 1 FROM users WHERE role = 'trainer' AND location_id = ?", [locationId]),
  ]);
  if (existingUser) {
    return fail(res, 400, 'That username is already in use.');
  }
  if (!location) {
    return fail(res, 400, 'Unknown location.');
  }
  if (existingTrainer) {
    return fail(res, 400, 'That location already has a trainer.');
  }

  await db.run(
    'INSERT INTO users (username, password_hash, role, location_id) VALUES (?, ?, ?, ?)',
    [username, hashPassword(password), 'trainer', locationId]
  );
  return res.status(201).json({ ok: true, message: `Trainer "${username}" created.` });
}));

router.post('/admin/trainers/:id/reset-password', requireApiRole('admin'), ah(async (req, res) => {
  const id = Number(req.params.id);
  const password = String(req.body.password || '');
  if (password.length < 6) return fail(res, 400, 'New password must be at least 6 characters.');
  const user = await db.get("SELECT id FROM users WHERE id = ? AND role = 'trainer'", [id]);
  if (!user) return fail(res, 404, 'Trainer not found.');
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), id]);
  return res.json({ ok: true, message: 'Password reset.' });
}));

router.post('/admin/trainers/:id/delete', requireApiRole('admin'), ah(async (req, res) => {
  const id = Number(req.params.id);
  const user = await db.get("SELECT username FROM users WHERE id = ? AND role = 'trainer'", [id]);
  if (!user) return fail(res, 404, 'Trainer not found.');
  await db.batch([
    { sql: 'UPDATE participants SET registered_by = NULL WHERE registered_by = ?', args: [id] },
    { sql: 'UPDATE scores SET recorded_by = NULL WHERE recorded_by = ?', args: [id] },
    { sql: 'DELETE FROM users WHERE id = ?', args: [id] },
  ]);
  return res.json({ ok: true, message: `Trainer "${user.username}" removed. Their participants were kept.` });
}));

/* ---------- Trainer ---------- */
async function locationFor(req) {
  if (!req.user.location_id) return null;
  return db.get('SELECT id, name, area, address, maps_url FROM locations WHERE id = ?', [req.user.location_id]);
}

async function trainerDashboard(req) {
  const location = await locationFor(req);
  const current = week.currentWeek();
  if (!location) {
    return { location: null, participants: [], stats: { total: 0, scored: 0, top: null, average: null }, weekStart: current };
  }
  const participants = await db.all(`
    SELECT p.id, p.name, p.phone, p.created_at, s.score, s.recorded_at
    FROM participants p
    LEFT JOIN scores s ON s.participant_id = p.id AND s.week_start = ?
    WHERE p.location_id = ? AND p.registered_by = ?
    ORDER BY (s.score IS NULL) ASC, s.score DESC, p.name ASC, p.id ASC
  `, [current, location.id, req.user.id]);

  const scored = participants.filter((p) => p.score !== null && p.score !== undefined);
  const stats = {
    total: participants.length,
    scored: scored.length,
    top: scored.length ? Math.max(...scored.map((p) => p.score)) : null,
    average: scored.length
      ? (scored.reduce((sum, p) => sum + p.score, 0) / scored.length).toFixed(1)
      : null,
  };
  return { location, participants, stats, weekStart: current };
}

router.get('/trainer/dashboard', requireApiRole('trainer'), ah(async (req, res) => {
  res.json(await trainerDashboard(req));
}));

router.post('/trainer/participants', requireApiRole('trainer'), ah(async (req, res) => {
  const location = await locationFor(req);
  if (!location) return fail(res, 400, 'Your account is not assigned to a location. Contact the admin.');
  const name = clean(req.body.name);
  const phone = clean(req.body.phone);
  if (!name) return fail(res, 400, 'Participant name is required.');
  if (name.length > 100) return fail(res, 400, 'Participant name is too long.');
  await db.run(`
    INSERT INTO participants (name, phone, location_id, registered_by)
    VALUES (?, ?, ?, ?)
  `, [name, phone, location.id, req.user.id]);
  return res.status(201).json({ ok: true, message: `${name} registered.` });
}));

router.post('/trainer/scores', requireApiRole('trainer'), ah(async (req, res) => {
  const location = await locationFor(req);
  if (!location) return fail(res, 400, 'Your account is not assigned to a location. Contact the admin.');
  const participantId = Number(req.body.participant_id);
  const score = Number(req.body.score);
  const weekStart = clean(req.body.week_start) || week.currentWeek();

  const participant = await db.get('SELECT id, name, location_id FROM participants WHERE id = ?', [participantId]);
  if (!participant || participant.location_id !== location.id) {
    return fail(res, 400, 'That participant does not belong to your location.');
  }
  if (!Number.isInteger(score) || score < 0 || score > 20) {
    return fail(res, 400, 'Score must be a whole number between 0 and 20.');
  }
  if (!week.isMonday(weekStart)) return fail(res, 400, 'Invalid week.');

  await db.run(`
    INSERT INTO scores (participant_id, week_start, shots, score, recorded_by)
    VALUES (?, ?, 20, ?, ?)
    ON CONFLICT(participant_id, week_start) DO UPDATE SET
      score = excluded.score,
      shots = excluded.shots,
      recorded_by = excluded.recorded_by,
      recorded_at = datetime('now')
  `, [participantId, weekStart, score, req.user.id]);
  return res.json({ ok: true, message: `Score ${score}/20 recorded for ${participant.name}.` });
}));

module.exports = router;
