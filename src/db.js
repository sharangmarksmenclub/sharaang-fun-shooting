const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('./config');
const { hashPassword } = require('./security');
const DEFAULT_LOCATIONS = require('./default-locations');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS locations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    area        TEXT NOT NULL DEFAULT '',
    address     TEXT NOT NULL DEFAULT '',
    maps_url    TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    username    TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role        TEXT NOT NULL CHECK (role IN ('admin', 'trainer')),
    location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS participants (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    phone       TEXT NOT NULL DEFAULT '',
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    registered_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS scores (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    week_start    TEXT NOT NULL,
    shots         INTEGER NOT NULL DEFAULT 20,
    score         INTEGER NOT NULL,
    recorded_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    recorded_at   TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (participant_id, week_start)
  );

  CREATE TABLE IF NOT EXISTS publications (
    week_start         TEXT PRIMARY KEY,
    published_at       TEXT NOT NULL DEFAULT (datetime('now')),
    total_participants INTEGER NOT NULL DEFAULT 0,
    data               TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_scores_week ON scores(week_start, score DESC);
  CREATE INDEX IF NOT EXISTS idx_participants_location ON participants(location_id);
  CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
`);

// Databases created before directions links existed need the column added.
const locationColumns = db.prepare('PRAGMA table_info(locations)').all().map((column) => column.name);
if (!locationColumns.includes('maps_url')) {
  db.exec("ALTER TABLE locations ADD COLUMN maps_url TEXT NOT NULL DEFAULT '';");
}

// Seed the admin account on first run. Override with environment variables.
const adminUsername = String(process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
const adminPassword = String(process.env.ADMIN_PASSWORD || 'admin123');
const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
if (!existingAdmin) {
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run(adminUsername, hashPassword(adminPassword), 'admin');
}

// Seed the academy's five Bangalore ranges on first run (only when no locations
// exist yet). After that, locations are managed from the admin panel.
if (!db.prepare('SELECT 1 FROM locations LIMIT 1').get()) {
  const insertLocation = db.prepare('INSERT INTO locations (name, area, address, maps_url) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN IMMEDIATE;');
  try {
    for (const location of DEFAULT_LOCATIONS) {
      insertLocation.run(location.name, location.area, location.address, location.maps_url);
    }
    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}

module.exports = db;
