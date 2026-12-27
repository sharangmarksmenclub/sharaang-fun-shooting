// Creates (or resets) a demo trainer account so the site can be tried instantly.
// Local testing only: it also adds a placeholder "Demo Range (Indiranagar)" location,
// which shows up in the public range list while it exists.
// Usage: npm run seed:demo
const db = require('../src/db');
const { hashPassword } = require('../src/security');

const USERNAME = 'demo';
const PASSWORD = 'demo123';
const LOCATION_NAME = 'Demo Range (Indiranagar)';

db.exec('BEGIN IMMEDIATE;');
try {
  let location = db.prepare('SELECT id FROM locations WHERE name = ?').get(LOCATION_NAME);
  if (!location) {
    const result = db.prepare('INSERT INTO locations (name, area, address) VALUES (?, ?, ?)')
      .run(LOCATION_NAME, 'Indiranagar', '100 Feet Road, Indiranagar, Bengaluru');
    location = { id: Number(result.lastInsertRowid) };
  }

  const existing = db.prepare("SELECT id FROM users WHERE username = ? AND role = 'trainer'").get(USERNAME);
  if (existing) {
    db.prepare('UPDATE users SET password_hash = ?, location_id = ? WHERE id = ?')
      .run(hashPassword(PASSWORD), location.id, existing.id);
  } else {
    db.prepare('INSERT INTO users (username, password_hash, role, location_id) VALUES (?, ?, ?, ?)')
      .run(USERNAME, hashPassword(PASSWORD), 'trainer', location.id);
  }
  db.exec('COMMIT;');
} catch (error) {
  db.exec('ROLLBACK;');
  throw error;
}

console.log(`Demo trainer ready at ${LOCATION_NAME}`);
console.log(`Username: ${USERNAME}`);
console.log(`Password: ${PASSWORD}`);
