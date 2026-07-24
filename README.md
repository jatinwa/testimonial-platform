# Testimonial Platform

A small testimonial collection tool: customers submit testimonials, the business owner moderates them in a dashboard, and approved ones show up on a public wall and an embeddable widget for third-party sites.

Built for the SDE-1 take-home assignment. See [`JOURNAL.md`](./JOURNAL.md) for the reasoning behind every non-obvious decision, and [`CLAUDE.md`](./CLAUDE.md) for the agent steering file used while building this.

## Stack

- **Backend:** `server/` — Node.js + Express, Prisma ORM, SQLite (file-based, zero external setup).
- **Frontend:** `client/` — Vite + React + React Router + Tailwind CSS.
- **Widget:** `server/public/widget.js` — a dependency-free vanilla JS embed script.
- **Demo:** `demo/demo.html` — a plain static HTML page proving the widget works on a third-party site.

Plain JavaScript throughout (no TypeScript) — see the journal for why.

## Running it locally

Requires Node.js 20+ (uses `node --env-file`, available since Node 20.6).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
npx prisma migrate dev    # creates server/prisma/dev.db and applies the schema
npm run seed              # optional: adds 5 sample testimonials (pending/approved/rejected mix)
npm run dev                # http://localhost:4000
```

Run the backend test suite (Vitest + Supertest, uses a separate disposable SQLite file — won't touch `dev.db`):

```bash
npm test
```

### 2. Frontend

In a second terminal:

```bash
cd client
npm install
npm run dev                # http://localhost:5173
```

The dev server proxies `/api` and `/uploads` to `http://localhost:4000` (see `client/vite.config.js`), so no CORS setup is needed locally. For a production build talking to a separately-hosted API, set `VITE_API_BASE_URL` before building.

### 3. Try the widget on a "third-party" page

With the backend running on port 4000, open `demo/demo.html` directly in a browser (double-click it, or `open demo/demo.html`). It's a plain static file with no build step — it loads `http://localhost:4000/widget.js` exactly as an external site would.

## The three screens

- **`/` — Submit a testimonial.** Public form: name, email, company, testimonial text, star rating, optional photo.
- **`/dashboard` — Moderation dashboard.** Lists submissions by status (pending / approved / rejected) with approve/reject actions. Intentionally unprotected — no login, per the assignment's non-goals.
- **`/wall` — Wall of Love.** Public, approved-only, paginated ("Load more").

## What's done

- Full P0 loop: submit → pending in dashboard → approve → appears on wall. Rejected testimonials are filtered out at the database query level on every public-facing endpoint (wall + widget), not just hidden in the UI.
- Embeddable `<script>`-tag widget with a customizable accent color (`data-accent`) and item limit (`data-limit`), plus `demo/demo.html` proving it renders on a plain external page.
- Duplicate submission guard (same email + same testimonial text is rejected with a clear message) and a lightweight junk/spam filter (too short, no letters, repeated-character spam).
- Optional photo upload (multer, stored to `server/uploads/`, served statically).
- Loading / empty / error states on the dashboard, wall, and widget — not just the happy path.
- Backend automated tests covering the exact P0 acceptance flow plus validation edge cases (6 tests, `server/tests/testimonials.test.js`).

## What's not done

- **No AI-powered feature** (P2 stretch — sentiment tagging / summarization). Cut to keep the P0/P1 scope solid within the time budget; see the journal for the trade-off.
- **No live deploy.** Everything is verified locally. SQLite's file-based nature also means it wouldn't survive most serverless hosts unmodified — a real deploy would need a swap to hosted Postgres first (small, well-understood change, just not made here).
- **No automated frontend tests.** The three React pages were verified with a real API end-to-end (curl against the actual running dev server, both directly against the backend and through the Vite proxy) and by code review, but not with a component-level test suite.
- **No pixel-level browser screenshot verification.** I attempted this with Playwright + headless Chromium, but the sandboxed dev environment was missing system shared libraries (`libnspr4.so` etc.) and had no passwordless `sudo` to install them. This is disclosed in the journal rather than silently skipped — if you have a normal machine, this is worth doing before considering the UI fully proven.

## Project structure

```
server/           Express API + Prisma + SQLite
  prisma/          schema.prisma, migrations, seed script
  src/
    app.js          Express app (middleware, routes, error handler) — importable without binding a port
    index.js         entry point, just calls app.listen
    db.js            shared Prisma client
    routes/testimonials.js   all API routes
    validation.js     field validation + duplicate/junk guard
    upload.js         multer config for optional photos
  public/widget.js  the embeddable widget script
  tests/            Vitest + Supertest, P0 flow + validation

client/            Vite + React + Tailwind
  src/
    api.js            the only place that knows the API base URL
    pages/            SubmitPage, DashboardPage, WallPage
    components/       StarRating, TestimonialCard, StatusBadge, States (loading/empty/error), Header

demo/demo.html     plain static HTML "third-party site" embedding widget.js
```
