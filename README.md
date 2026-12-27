# Sharaang Fun Shooting Academy

Website for tracking fun-shooting participants across multiple Bangalore ranges and publishing weekly leaderboards.

## What it does

- **Public** — home page with package details and range list (with Google Maps directions links); leaderboard with **top 10 overall** and **top 10 per location**, grouped by week.
- **Admin** — creates range locations and one trainer login per location, resets trainer passwords.
- **Trainer** — logs in with a location-specific username/password, registers participants, and records each participant's score (hits out of 20) for the current week.
- **Weekly leaderboard** — scores are grouped Monday–Sunday. A job snapshots finished weeks and refreshes the current week on Sundays, so archived boards are browsable any time. Ranks use standard competition ranking (1, 2, 2, 4).

Package: **₹500 = 20 shots** at any range, any time.

## Run locally

Requires Node.js 22.13+ (uses the built-in `node:sqlite`).

```bash
npm install
npm run build
npm start
```

Open http://localhost:3000

The entire frontend is a **React 19 single-page app** (Vite + React Router, in `client/`), built to `dist/` and served by Express. The backend (`server.js`, `src/routes/api.js`) exposes a JSON API under `/api/*` and serves the built frontend for all page routes. For frontend development with hot reload, run `npm run dev:client` (Vite on port 5173, proxying `/api` to the backend on port 3000) alongside `npm start`, and rebuild with `npm run build` before deploying changes.

Default admin login: `admin` / `admin123`. Change it with environment variables on first run:

```bash
ADMIN_USERNAME=owner ADMIN_PASSWORD=strongpass npm start
```

After that, use the admin panel to add locations and trainer accounts. Trainer usernames are case-insensitive and each location gets exactly one trainer.

### Demo trainer account (local testing only)

For trying the trainer flow on your own machine:

- Username: `demo`
- Password: `demo123`

Create or reset it with:

```bash
npm run seed:demo
```

It is assigned to a placeholder "Demo Range (Indiranagar)" location, which also shows up in the public range list while it exists. On a live site, delete the `demo` trainer and the "Demo Range (Indiranagar)" location from the admin panel afterwards. The hint on the trainer login page disappears automatically once the demo account is gone.

## Ranges

On first run (when no locations exist yet) the database is seeded with the academy's five Bangalore ranges:

| Range | Area | Address |
| --- | --- | --- |
| Sharaang Marksmen Club – HSR Layout | HSR Layout | 2628, 27th Main Rd, above Juice Junction, Sector 2, 1st Sector, HSR Layout, Bengaluru, Karnataka 560102 |
| Sharaang Marksmen Club – Koramangala | Koramangala | 6th Cross Rd, 6th Block, Koramangala, Bengaluru, Karnataka 560095 |
| Sharaang Marksmen Club – JP Nagar | JP Nagar | Fettle Fitness and Sports, Raghavana Palya, next to Sumatra, Royal Lakefront Residency Phase 3, 8th Phase, J. P. Nagar, Bengaluru, Karnataka 560108 |
| Sharaang Marksmen Club – Panathur | Panathur | Munnireddy Layout, Panathur, Bengaluru, Karnataka 560087 |
| Sharaang Marksmen Club – Varthur | Varthur | Play Arena, LG87, Gunjur - Mugalur Rd, Halasahalli Thippasandra, Varthur, Bengaluru, Karnataka 560087 |

They appear on the home page ("Find a range near you"), in the per-range leaderboards, and in the chatbot's location answers. Each range also has a **Directions on Google Maps** link (a `https://www.google.com/maps/dir/?api=1&destination=...` URL stored in `locations.maps_url`) that opens turn-by-turn directions in Google Maps; the same link shows in the admin range list and as a "Directions · <area>" chip in the chatbot. After the first run, ranges are managed from the admin panel (add, edit, delete, including the optional Google Maps directions link); the seed only runs when the locations table is empty.

## Data

SQLite database and the session secret live in `data/` (created automatically, git-ignored). Delete `data/` to start fresh — the admin account and the five ranges are re-seeded automatically.

## Design

An editorial "heritage club" look: deep ink-green and ivory with brass detailing, Playfair Display headings and Jost UI text. Both fonts are bundled locally in `public/fonts`, so the site has no external font dependency. The homepage hero animates the supplied Walther LG400 rifle and Armourer K12 pistol photos (backgrounds removed, bundled as `public/walther-lg400.png` and `public/armourer-k12.png`) at large size across the full hero width. They drift, sway and recoil on staggered loops, with alternating muzzle flashes, smoke, expanding target hits, a slow radar sweep, and falling shell casings. All motion is CSS-driven and disabled under `prefers-reduced-motion`.

## Chatbot

A mascot chatbot (bottom-right button on every page) answers website questions instantly: price/shots, range locations (fetched live from `/api/chat-info`), the current week's leaderboard, how to join, scoring, timings, trainer/admin login, the demo account, and password resets. The mascot is the supplied vector illustration (`public/mascot.svg`), so it stays perfectly sharp at any size.

## Theme

The site supports light and dark modes. Use the sun/moon button in the top navigation to switch; the choice is saved in the browser and follows your system preference until you choose one.

## Routes

| Path | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Home |
| `/leaderboard` | Public | Current week's board (`?week=YYYY-MM-DD` for archives) |
| `/admin/login` | Public | Admin login |
| `/trainer/login` | Public | Trainer login |
| `/admin` | Admin | Overview |
| `/admin/locations` | Admin | Add / edit / delete ranges (incl. Google Maps directions link) |
| `/admin/trainers` | Admin | Create / reset / remove trainer accounts |
| `/trainer` | Trainer | Register participants, record scores |

## Hosting

**GitHub Pages cannot run this site.** GitHub Pages only serves static files; this app needs the Node.js server (`server.js`), the `/api` routes, trainer/admin logins and the SQLite database. The recommended setup is:

1. **Source code on GitHub** — push this repository to GitHub.
2. **Deploy it as a Node web service** on a host that can run Node and keep a disk, for example [Render](https://render.com), [Railway](https://railway.com) or [Fly.io](https://fly.io), connected to the GitHub repo.

The app is ready for that:

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Node version: 22.13+ (the `Dockerfile` uses Node 24)
- Environment variables:
  - `ADMIN_USERNAME`, `ADMIN_PASSWORD` — the admin login created on first run. Change from the default `admin` / `admin123` before going live.
  - `DATA_DIR` — folder for the SQLite database and session secret (defaults to `data/` in the project). Point this at the host's **persistent disk / volume** (for example `/var/data` on Render, with the disk mounted at the same path) so accounts, participants and scores survive restarts and redeploys.
  - `PORT` — set automatically by most hosts (defaults to `3000`).
- The `Dockerfile` builds the frontend and serves it with Express; mount a volume at `/app/data` and set `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

### Deploy on Render (one-click blueprint)

The repo includes a `render.yaml` blueprint that configures a Node web service, a 1 GB persistent disk mounted at `/var/data` (`DATA_DIR`), Node 24 and an `ADMIN_PASSWORD` prompt:

1. Sign in at [dashboard.render.com](https://dashboard.render.com) with GitHub (account `sharangmarksmenclub`).
2. **New + → Blueprint**, pick the `sharaang-fun-shooting` repo and click **Apply**.
3. Enter the `ADMIN_PASSWORD` when prompted (this becomes the `admin` login).
4. Render builds the site and gives you a public `https://…onrender.com` URL. Every push to `main` redeploys automatically.

The blueprint uses Render's **Starter** plan because persistent disks are not available on the free instance type; without a disk, the SQLite database would be reset on every deploy or restart.

### Deployment checklist

- Run `npm run build` so `dist/` contains the latest React frontend, then `npm start`.
- Set a strong `ADMIN_PASSWORD` before exposing the app.
- Sessions are signed cookies; the signing secret is generated once in `data/session-secret` (or `$DATA_DIR/session-secret`). Keep it safe and stable across restarts.
- Run behind HTTPS in production so cookies are not sent over plain HTTP. Hosts like Render and Railway give you HTTPS automatically.
- `data/` (database, session secret) is git-ignored and never committed. The first run creates the admin account and seeds the five ranges automatically.
