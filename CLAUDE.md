# CLAUDE.md

Steering notes for AI coding agents (Claude Code or similar) working in this repo. Read this before making changes.

## What this is

A small testimonial platform (SDE-1 take-home assignment): businesses collect testimonials, moderate them, and show approved ones on a public wall + an embeddable widget. See `README.md` for the feature list and `JOURNAL.md` for the reasoning behind every non-obvious decision.

## Stack (do not change without discussing)

- **Backend:** `server/` — Node.js + Express, plain JavaScript (no TypeScript). Prisma ORM over SQLite (file DB, zero external setup).
- **Frontend:** `client/` — Vite + React (plain JS, not TS), React Router, Tailwind CSS.
- **Widget:** `server/public/widget.js`, a dependency-free vanilla JS script served statically — it runs on third-party pages, so it must not assume React, Tailwind, or any bundler is present.
- **Demo:** `demo/demo.html` — a plain static HTML file (no build step) that proves the widget works outside this app.

## Non-negotiables from the assignment brief

- **No authentication.** The dashboard route is intentionally unprotected. Do not add login, sessions, or auth middleware — it's an explicit non-goal.
- **One business, one owner.** No multi-tenant modeling, no roles/permissions.
- **Rejected testimonials must never appear on `/wall` or in the widget feed.** Any query touching those two surfaces must filter `status = "approved"` at the database layer, not just in the UI.
- **No email notifications, no payments.**

## Conventions

- Keep the backend framework-thin: routes call into `validation.js` / Prisma directly, no unnecessary service-layer abstraction for a CRUD app this size.
- Status is a plain string (`"pending" | "approved" | "rejected"`), not a Prisma enum — SQLite's Prisma connector doesn't support native enums.
- Every list-returning endpoint used by the frontend should support the loading/empty/error UI states — don't add an endpoint that a page can't gracefully show "no data yet" for.
- Prefer editing existing files over adding new abstractions. This is a ~6–10 hour scope; do not introduce patterns (state managers, DI containers, generic repositories) that a project this size doesn't need.
- Run `npm run build` (client) and the backend test suite before considering a change done — see `README.md` for exact commands.

## Where things live

- `server/prisma/schema.prisma` — the one data model (`Testimonial`).
- `server/src/routes/testimonials.js` — all API routes.
- `server/src/validation.js` — field validation + duplicate/junk submission guard.
- `server/tests/` — Vitest + supertest, covers the P0 acceptance flow end to end.
- `client/src/pages/` — the three screens: `SubmitPage`, `DashboardPage`, `WallPage`.
- `client/src/api.js` — the only place that knows the API base URL / fetch conventions.

## If you're an agent picking up this repo

Read `JOURNAL.md` first — it records the decisions that aren't obvious from the code (why SQLite, why script-tag over iframe for the widget, what was deliberately cut). Don't relitigate those without a reason; add a new journal entry if you change one.
