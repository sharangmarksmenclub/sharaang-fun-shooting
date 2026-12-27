const express = require('express');
const path = require('node:path');
const fs = require('node:fs');

const { PORT } = require('./src/config');
require('./src/db'); // initialise schema and seed the admin account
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
  console.error(err);
  res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
});

// Publish finished weeks and refresh the current week on Sundays.
leaderboard.runPublishJob();
setInterval(leaderboard.runPublishJob, 60 * 60 * 1000).unref();

app.listen(PORT, () => {
  console.log(`Sharaang Fun Shooting running at http://localhost:${PORT}`);
  console.log(`Admin login: ${process.env.ADMIN_USERNAME || 'admin'} / ${process.env.ADMIN_PASSWORD || 'admin123'} (change via env vars)`);
  if (!hasBuiltFrontend) console.log('Note: React frontend not built yet — run "npm run build" for the full site.');
});
