# Sharaang Fun Shooting Academy

Website for tracking fun-shooting participants across multiple Bangalore ranges and publishing weekly leaderboards.

## What it does

- **Public** — home page with package details and range list (with Google Maps directions links); leaderboard with **top 10 overall** and **top 10 per location**, grouped by week.
- **Admin** — creates range locations and one trainer login per location, resets trainer passwords.
- **Trainer** — logs in with a location-specific username/password, registers participants, and records each participant's score (hits out of 20) for the current week.
- **Weekly leaderboard** — scores are grouped Monday–Sunday. A job snapshots finished weeks and refreshes the current week on Sundays, so archived boards are browsable any time. Ranks use standard competition ranking (1, 2, 2, 4).

Package: **₹500 = 20 shots** at any range, any time.

## Run locally

Requires Node.js 22.13+. No database server is needed: locally the app stores data in a SQLite file using libSQL (`@libsql/client`), the open-source SQLite-compatible engine.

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

After that, use the admin panel to add locations and trainer accounts. Trainer usernames are case-insensitive and each location gets exactly one trainer. When `ADMIN_PASSWORD` is set explicitly, it is kept in sync on every start, so changing the variable and restarting updates the admin password.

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

They appear on the home page ("Find a range near you"), in the per-range leaderboards, and in the chatbot's location answers. Each range also has a **Directions on Google Maps** link (a `https://www.google.com/maps/dir/?api=1&destination=...` URL stored in `locations.maps_url`) that opens turn-by-turn directions in Google Maps; the same link shows in the admin range list and as a "Directions – <area>" chip in the chatbot. After the first run, ranges are managed from the admin panel (add, edit, delete, including the optional Google Maps directions link); the seed only runs when the locations table is empty.

## Data

- **Local development / self-hosting:** the SQLite database file and the session secret live in `data/` (created automatically, git-ignored). Delete `data/` to start fresh — the admin account and the five ranges are re-seeded automatically. `DATA_DIR` can move this folder (for example onto a mounted volume).
- **Cloud database (free hosting):** when `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set, every query goes to [Turso Cloud](https://turso.tech) (hosted libSQL, free tier) instead of the local file. Nothing needs to be written to disk, so the app runs on hosts with an ephemeral filesystem. The schema, admin account and five ranges are created automatically on first start.
- **Sessions:** signed with `SESSION_SECRET` when set; otherwise a random secret is generated once and stored in `data/session-secret`.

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
| `/admin/trainers` | Admin | Create, reset or remove trainer accounts |
| `/trainer` | Trainer | Register participants, record scores |

## Hosting (free, open-source stack)

**GitHub Pages cannot run this site** — Pages only serves static files, while this app needs the Node.js server (`server.js`), the `/api` routes, trainer/admin logins and a database. The recommended stack costs **₹0/month** and needs no credit card:

| Piece | Service | What it does |
| --- | --- | --- |
| Code | **GitHub** (this repo) | Source, history, auto-deploy trigger on every push to `main` |
| App server | **Render Free** web service | Runs Node 24 + Express + the built React frontend, HTTPS included |
| Database | **Turso Free** (hosted libSQL/SQLite) | Stores accounts, participants, scores and leaderboard archives — no local disk needed |

Everything in the app is open source: React, Vite, Express, libSQL/SQLite, and Node. Render is free for one web service (750 instance hours per month, 512 MB RAM, 5 GB bandwidth); it **spins down after 15 idle minutes** and wakes on the next visit (about a minute). Turso Free includes 5 GB storage, 500M row reads and 10M row writes per month.

### One-time setup

**1. Create the free Turso database**

1. Sign in at [turso.tech](https://turso.tech) with GitHub (account `sharangmarksmenclub`).
2. Create a **libSQL** database (the SQLite-compatible type — not the newer "Turso Database" engine), e.g. `sharaang-fun-shooting`, in the region closest to Bangalore (Mumbai/Singapore).
3. Copy the database URL — it looks like `libsql://sharaang-fun-shooting-<org>.turso.io`.
4. Create a database **token** (read/write) and copy it — it is shown only once.

**2. Deploy on Render**

1. Sign in at [dashboard.render.com](https://dashboard.render.com) with GitHub (account `sharangmarksmenclub`).
2. Click **New + → Blueprint**, choose the `sharaang-fun-shooting` repo and click **Apply**. The repo's `render.yaml` fills in the rest (Node 24, `plan: free`, region Singapore, build `npm ci --include=dev && npm run build`, start `npm start`).
3. When prompted, enter:
   - `TURSO_DATABASE_URL` — the `libsql://…` URL from step 1
   - `TURSO_AUTH_TOKEN` — the token from step 1
   - `ADMIN_PASSWORD` — the password you want for the `admin` login
4. Click **Deploy**. Render builds the site and gives you a public `https://…onrender.com` URL. On first start the app creates its tables, seeds the five Bangalore ranges and the admin account. Every later push to `main` redeploys automatically.

**3. Optional — keep it warm:** Render sleeps after 15 minutes without traffic. The 750 free instance hours cover one service running all month, so a free uptime pinger ([cron-job.org](https://cron-job.org) or [UptimeRobot](https://uptimerobot.com)) requesting `https://<your-app>.onrender.com/api/home` every 10 minutes keeps the site instant.

### Environment variables

| Variable | Needed | Purpose |
| --- | --- | --- |
| `TURSO_DATABASE_URL` | Cloud DB | `libsql://…` URL of the Turso database. Omit to use a local SQLite file instead. |
| `TURSO_AUTH_TOKEN` | Cloud DB | Token for the Turso database. |
| `SESSION_SECRET` | Cloud DB | Random string used to sign login cookies. `render.yaml` generates one automatically. |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Recommended | Admin login created on first run (default `admin` / `admin123`). Changing `ADMIN_PASSWORD` later and restarting/redeploying updates the admin password. |
| `DATA_DIR` | Local-file mode only | Folder for the SQLite file and session secret when not using Turso (defaults to `data/`). Must be a persistent disk on a host. |
| `PORT` | No | Port to listen on (default `3000`; set automatically by most hosts). |

### Other ways to host

- **Always-on server / VPS with Docker:** `Dockerfile` builds the frontend and runs the server with a local SQLite file. Mount a volume at `/app/data` (or set `DATA_DIR`) and set `ADMIN_PASSWORD`; optionally pass `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` to use Turso instead. Works on any open-source-friendly VPS, an always-free VM, or a spare computer.
- **Other Node hosts:** any host that runs `npm ci --include=dev && npm run build` then `npm start` works. Without Turso it needs a persistent disk for `DATA_DIR`; with Turso it does not.
- **Paid convenience:** Render's Starter plan (~$7/month) removes the spin-down delay and lets you attach a persistent disk (`DATA_DIR=/var/data`) if you prefer a local database file.

### Deployment checklist

- Use HTTPS (Render does this automatically; cookies are `HttpOnly` + `SameSite=Lax`).
- Set a strong `ADMIN_PASSWORD` before going live. To change it later, update the variable on the host and redeploy (it is applied on the next start).
- Keep `SESSION_SECRET` stable (and secret) so logins survive restarts.
- `data/` (local database, session secret) is git-ignored and never committed. In Turso mode nothing is stored on disk.
- The first run creates the admin account and seeds the five ranges automatically; manage trainers and ranges from the admin panel afterwards.
