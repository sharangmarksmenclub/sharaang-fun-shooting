const express = require('express');
const path = require('node:path');
const fs = require('node:fs');

const { PORT } = require('./src/config');
const db = require('./src/db');
const { attachUser } = require('./src/auth');
const leaderboard = require('./src/leaderboard');

const app = express();

// React frontend (built with Vite into dist/)
const DIST_DIR = path.join(__dirname, 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');
const hasBuiltFrontend = fs.existsSync(INDEX_FILE);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(attachUser);

app.use('/api', require('./src/routes/api'));

// Static assets from the React build (fonts, images, CSS are copied there from public/)
if (hasBuiltFrontend) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(INDEX_FILE);
  });
} else {
  app.use(express.static(path.join(__dirname, 'public')));
  app.use((req, res) => {
    res.status(503).send('Frontend not built yet. Run: npm run build');
  });
}

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  // Malformed or oversized request bodies are the client's fault, not a server error.
  if (err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')) {
    return res.status(err.status || 400).json({ error: 'Invalid request body.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
});

async function publishJob() {
  try {
    await leaderboard.runPublishJob();
  } catch (error) {
    console.error('Weekly publish job failed:', error);
  }
}

async function start() {
  await db.init(); // create tables and seed the admin account + ranges on first run
  console.log(`Database: ${db.describe()}`);

  // Publish finished weeks and refresh the current week on Sundays.
  await publishJob();
  setInterval(publishJob, 60 * 60 * 1000).unref();

  app.listen(PORT, () => {
    console.log(`Sharaang Fun Shooting running at http://localhost:${PORT}`);
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    if (process.env.ADMIN_PASSWORD) {
      console.log(`Admin login: ${adminUser} (password from ADMIN_PASSWORD)`);
    } else if (process.env.NODE_ENV === 'production') {
      console.log(`Admin login: ${adminUser} / admin123 (default — set ADMIN_PASSWORD to change it)`);
    } else {
      console.log(`Admin login: ${adminUser} / admin123`);
    }
    if (!hasBuiltFrontend) console.log('Note: React frontend not built yet — run "npm run build" for the full site.');
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
