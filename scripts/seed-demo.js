// Creates (or resets) a demo trainer account so the site can be tried instantly.
// Local testing only: it also adds a placeholder "Demo Range (Indiranagar)" location,
// which shows up in the public range list while it exists.
// Usage: npm run seed:demo
const db = require('../src/db');
const { hashPassword } = require('../src/security');

const USERNAME = 'demo';
const PASSWORD = 'demo123';
const LOCATION_NAME = 'Demo Range (Indiranagar)';

async function main() {
  await db.init();

  const existingLocation = await db.get('SELECT id FROM locations WHERE name = ?', [LOCATION_NAME]);
  let locationId;
  if (existingLocation) {
    locationId = existingLocation.id;
  } else {
    const result = await db.run(
      'INSERT INTO locations (name, area, address) VALUES (?, ?, ?)',
      [LOCATION_NAME, 'Indiranagar', '100 Feet Road, Indiranagar, Bengaluru']
    );
    locationId = result.lastInsertRowid;
  }

  const existing = await db.get("SELECT id FROM users WHERE username = ? AND role = 'trainer'", [USERNAME]);
  if (existing) {
    await db.run(
      'UPDATE users SET password_hash = ?, location_id = ? WHERE id = ?',
      [hashPassword(PASSWORD), locationId, existing.id]
    );
  } else {
    await db.run(
      'INSERT INTO users (username, password_hash, role, location_id) VALUES (?, ?, ?, ?)',
      [USERNAME, hashPassword(PASSWORD), 'trainer', locationId]
    );
  }

  console.log(`Demo trainer ready at ${LOCATION_NAME}`);
  console.log(`Username: ${USERNAME}`);
  console.log(`Password: ${PASSWORD}`);
}

main()
  .then(() => db.close())
  .catch(async (error) => {
    console.error(error);
    await db.close().catch(() => {});
    process.exitCode = 1;
  });
