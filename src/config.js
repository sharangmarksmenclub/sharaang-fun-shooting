const path = require('node:path');
const fs = require('node:fs');

// DATA_DIR can point at a persistent disk on hosts where the app folder is
// replaced on every deploy. Admin password/session data live here.
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

module.exports = {
  DATA_DIR,
  DB_PATH: path.join(DATA_DIR, 'academy.db'),
  SECRET_PATH: path.join(DATA_DIR, 'session-secret'),
  PORT: Number(process.env.PORT) || 3000,
};
