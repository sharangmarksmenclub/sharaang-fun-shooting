// Database layer built on libSQL (@libsql/client) — the open-source, SQLite-compatible
// engine. It runs in two modes with the same code:
//   - Local dev: a SQLite file on disk (data/academy.db) when TURSO_DATABASE_URL is unset.
//   - Production: Turso Cloud (or any libSQL server) when TURSO_DATABASE_URL and
//     TURSO_AUTH_TOKEN are set. No local disk is needed, so the app can run on free
//     hosts with an ephemeral filesystem.
const { pathToFileURL } = require('node:url');
const { createClient } = require('@libsql/client');
const { DB_PATH } = require('./config');
const { hashPassword, verifyPassword } = require('./security');
const DEFAULT_LOCATIONS = require('./default-locations');

const REMOTE_URL = String(process.env.TURSO_DATABASE_URL || '').trim();
const REMOTE_TOKEN = String(process.env.TURSO_AUTH_TOKEN || '').trim();
const USING_REMOTE = Boolean(REMOTE_URL);
const DATABASE_URL = REMOTE_URL || pathToFileURL(DB_PATH).href;

const client = createClient({
  url: DATABASE_URL,
  authToken: USING_REMOTE && REMOTE_TOKEN ? REMOTE_TOKEN : undefined,
});

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS locations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    area        TEXT NOT NULL DEFAULT '',
    address     TEXT NOT NULL DEFAULT '',
    maps_url    TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    username    TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role        TEXT NOT NULL CHECK (role IN ('admin', 'trainer')),
    location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS participants (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    phone       TEXT NOT NULL DEFAULT '',
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    registered_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS scores (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    week_start    TEXT NOT NULL,
    shots         INTEGER NOT NULL DEFAULT 20,
    score         INTEGER NOT NULL,
    recorded_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    recorded_at   TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (participant_id, week_start)
  )`,
  `CREATE TABLE IF NOT EXISTS publications (
    week_start         TEXT PRIMARY KEY,
    published_at       TEXT NOT NULL DEFAULT (datetime('now')),
    total_participants INTEGER NOT NULL DEFAULT 0,
    data               TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_scores_week ON scores(week_start, score DESC)',
  'CREATE INDEX IF NOT EXISTS idx_participants_location ON participants(location_id)',
  'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)',
];

async function doInit() {
  if (DATABASE_URL.startsWith('file:')) {
    await client.execute('PRAGMA journal_mode = WAL;');
    await client.execute('PRAGMA foreign_keys = ON;');
  } else {
    // Turso enables foreign keys by default; set it explicitly when the server allows it.
    try {
      await client.execute('PRAGMA foreign_keys = ON;');
    } catch {
      /* not supported by the remote server — its default applies */
    }
  }

  for (const statement of SCHEMA) {
    await client.execute(statement);
  }

  // Databases created before directions links existed need the column added.
  const locationColumns = (await client.execute('PRAGMA table_info(locations)')).rows.map((column) => column.name);
  if (!locationColumns.includes('maps_url')) {
    await client.execute("ALTER TABLE locations ADD COLUMN maps_url TEXT NOT NULL DEFAULT '';");
  }

  // Seed the admin account on first run. Override with environment variables.
  // When ADMIN_PASSWORD is set explicitly, it is kept in sync on every start, so
  // changing the variable on the host and redeploying changes the admin password.
  const adminUsername = String(process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const adminPassword = String(process.env.ADMIN_PASSWORD || 'admin123');
  const existingAdmin = (await client.execute("SELECT id, password_hash FROM users WHERE role = 'admin' LIMIT 1")).rows[0];
  if (!existingAdmin) {
    await client.execute({
      sql: 'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
      args: [adminUsername, hashPassword(adminPassword), 'admin'],
    });
  } else if (process.env.ADMIN_PASSWORD && !verifyPassword(adminPassword, existingAdmin.password_hash)) {
    await client.execute({
      sql: 'UPDATE users SET password_hash = ? WHERE id = ?',
      args: [hashPassword(adminPassword), existingAdmin.id],
    });
  }

  // Seed the academy's five Bangalore ranges on first run (only when no locations
  // exist yet). After that, locations are managed from the admin panel.
  const anyLocation = (await client.execute('SELECT 1 FROM locations LIMIT 1')).rows[0];
  if (!anyLocation) {
    await client.batch(
      DEFAULT_LOCATIONS.map((location) => ({
        sql: 'INSERT INTO locations (name, area, address, maps_url) VALUES (?, ?, ?, ?)',
        args: [location.name, location.area, location.address, location.maps_url],
      })),
      'write'
    );
  }
}

let readyPromise = null;

// Runs schema creation and seeding once per process. Every query helper below waits
// for this, so callers never have to worry about ordering.
function init() {
  if (!readyPromise) {
    readyPromise = doInit().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}

function toArgs(args) {
  return Array.isArray(args) ? args : [];
}

async function all(sql, args = []) {
  await init();
  const result = await client.execute({ sql, args: toArgs(args) });
  return result.rows.map((row) => ({ ...row }));
}

async function get(sql, args = []) {
  await init();
  const result = await client.execute({ sql, args: toArgs(args) });
  return result.rows.length ? { ...result.rows[0] } : undefined;
}

async function run(sql, args = []) {
  await init();
  const result = await client.execute({ sql, args: toArgs(args) });
  return {
    changes: Number(result.rowsAffected || 0),
    lastInsertRowid:
      result.lastInsertRowid === undefined || result.lastInsertRowid === null
        ? undefined
        : Number(result.lastInsertRowid),
  };
}

// Runs several write statements atomically (a single transaction).
async function batch(statements) {
  await init();
  return client.batch(
    statements.map((statement) => ({ sql: statement.sql, args: toArgs(statement.args) })),
    'write'
  );
}

function describe() {
  if (!USING_REMOTE) return `local file (${DB_PATH})`;
  try {
    return `Turso Cloud (${new URL(REMOTE_URL.replace(/^libsql:/, 'https:')).host})`;
  } catch {
    return 'remote libSQL';
  }
}

function close() {
  return client.close();
}

module.exports = { init, all, get, run, batch, close, describe, USING_REMOTE };
