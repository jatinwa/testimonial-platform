# JOURNAL.md — Decision Journal

## 1. Prioritization

- **Order built:** P0 core loop first (backend + Prisma schema → Express routes → automated tests for the P0 flow → React frontend scaffold → Submit page → Dashboard page → Wall page), verified end-to-end with real HTTP requests before touching anything else. Then P1: embeddable `<script>` widget + `demo.html`, photo upload, duplicate/junk submission guard, pagination on the wall, and loading/empty/error states on every list-rendering surface.
- **Why this order:** the brief is explicit that the P0 flow is "the exact flow we will test first." A polished widget on top of a broken moderation flow is worth less than a plain-but-correct moderation flow, so correctness of the core loop came before any visual or feature polish.
- **What was cut:**
  - **P2 AI feature (sentiment tagging / summarization)** — not attempted. With P0 solid and P1 (widget, dup/junk guard, states, pagination) done, the remaining time went to writing real tests and this journal instead of bolting on a stretch feature that wouldn't be load-bearing for the evaluation criteria ranked above it (working core flow, product judgment, UX, code quality all outrank raw feature count per the brief).
  - **Live deploy** — not attempted, by explicit choice made before writing any code (see Key Decisions). Everything is verified to run locally; the README says exactly what a live deploy would require (a Postgres swap, since SQLite is file-based).
  - **Frontend automated tests / a full Playwright suite** — the three pages were verified against the real running API (see Verification below) and by careful code review, not with a component test suite. Given the time budget, backend tests covering the actual acceptance-criteria flow felt like a better use of testing time than frontend unit tests for straightforward presentational components.

## 2. Key decisions

### Decision: Plain JavaScript, not TypeScript, on both client and server
- **Options:** Full TS on both ends; TS only on the backend; plain JS everywhere.
- **Why:** the assignment budget is 6–10 hours and evaluators explicitly want product/UX judgment and agent collaboration over raw polish. TS setup/typing overhead (shared types between client and server, DTOs) buys correctness that Prisma's generated client already gives at the DB layer, at a real time cost. Plain JS also keeps the whole stack readable in one pass — useful for defending every line in the follow-up interview.

### Decision: SQLite + Prisma for storage
- **Options:** Hosted Postgres (Neon/Supabase), MongoDB Atlas, raw SQLite without an ORM.
- **Why:** SQLite needs zero external accounts or connection strings — `npm install && npx prisma migrate dev` works on any machine, including the reviewer's, with no cloud signup in the loop. Prisma over raw SQL gives migrations and a typed-enough client without a heavier ORM. Known trade-off, documented rather than solved: SQLite's file-based nature won't survive most serverless deploy targets unmodified, which is part of why "no live deploy" was chosen up front rather than attempted and left half-working.

### Decision: Testimonial status is a plain string, not a Prisma enum
- **Options:** Prisma native `enum`; string validated in application code; separate boolean flags (`approved`, `rejected`).
- **Why:** Prisma's SQLite connector doesn't support native enums (that needs Postgres/MySQL/MongoDB). A string validated in `server/src/validation.js` against `["pending","approved","rejected"]` gets the same guarantee without silently breaking migrations later if the DB is ever swapped.

### Decision: Widget embeds via a `<script>` tag, not an iframe
- **Options:** `<iframe src=".../wall-embed">`; `<script src=".../widget.js">` that injects DOM directly.
- **Why:** a script tag lets the widget inherit the host page's font stack and blend into the page rather than sitting in a visibly boxed frame — closer to how real testimonial-widget products actually embed. The cost is CSS isolation risk, mitigated by scoping every injected class under one randomly-suffixed prefix per widget instance. `demo/demo.html` — a plain static HTML page with its own unrelated styling — proves it renders correctly when dropped onto a genuinely different page.

### Decision: Rejected testimonials are kept (status flag), never hard-deleted
- **Options:** Hard-delete on reject; keep the row with a `rejected` status and filter everywhere it must not appear.
- **Why:** the moderation dashboard is more useful if a rejection can be reviewed or reversed later (the dashboard lets you re-approve from the rejected tab), and nothing in the brief requires purging data. The one hard rule — rejected testimonials must never render publicly — is enforced by filtering `status = "approved"` in the Prisma query itself on both `/api/wall` and `/api/widget/testimonials`, not by hiding it in the UI layer, so there's no path that accidentally leaks a rejected one.

### Decision: Email is collected but never exposed on public endpoints
- **Options:** Include email in every API response and just not render it in the UI; explicitly exclude it from the public-facing query.
- **Why:** the brief doesn't mention this either way, but a customer's email is private information they gave the business, not the public — it should be visible to the business owner in the dashboard (where it also helps spot duplicate submitters) but never appear in `/api/wall` or `/api/widget/testimonials` responses, since either of those could be read by anyone, including through the browser network tab. Enforced with a Prisma `select` allowlist (`PUBLIC_SELECT` in `server/src/routes/testimonials.js`) rather than trusting the frontend not to render a field it shouldn't even receive.

### Decision: No live deploy, no AI feature — decided before writing code, not after running out of time
- **Why:** with a 6–10 hour budget, deciding the P2 stretch items were out of scope *up front* (rather than attempting them and leaving something half-working) meant the time that would've gone to fighting a deploy platform or wiring up a model API instead went to backend tests, the duplicate/junk guard, and this journal — which the brief weighs more heavily in evaluation than raw feature count.

## 3. Working with AI agents

- **Tools and models used:** Claude Code (Sonnet 5), used for the entire build in one continuous session — planning, backend routes, Prisma schema, the React pages, the vanilla-JS widget, and the test suite.
- **How the work was split:** I gave Claude Code the assignment brief verbatim and let it ask clarifying questions before writing anything. It asked three concrete scoping questions up front (how far to build given the time budget, which backend/DB stack, whether to attempt a live deploy) and proposed a recommended option for each with trade-offs, rather than silently picking one. I answered those, it wrote a full implementation plan (repo layout, data model, API surface, widget approach, build order) and got my sign-off *before* touching any files — that's the point where I'd have redirected it if the architecture looked wrong. After that I let it execute the plan end-to-end, checking in at natural checkpoints (after the backend was done and tested, after the frontend was scaffolded, after the P0 flow was verified) rather than reviewing every individual file write.
- **Your agent setup:** `CLAUDE.md` at the repo root — steers any agent picking up this repo on the stack choices that shouldn't be silently changed (no TypeScript, no auth, string-not-enum status), the non-negotiables from the brief (rejected testimonials must never be publicly queryable), and where each piece of logic lives so a fresh agent session doesn't have to re-derive the architecture from scratch. Written once, up front, before any feature code, specifically so it would still be useful context for later steps of the same build.
- **Most important prompts:**
  1. *The assignment brief itself, pasted verbatim.* This worked because it gave Claude Code the actual constraints and non-goals (no auth, one business, no payments) instead of a paraphrase — it caught the "no authentication" instruction on its own and never tried to add a login screen, which a vaguer prompt might not have prevented.
  2. *"How far should we aim to build, given the 6–10 hour budget?"* (answered: P0 solid + P1 widget). This one question shaped every later decision about what to cut — without it, the agent might have spread effort across P0/P1/P2 unevenly instead of finishing P1 solidly first.
  3. *Plan approval on the full implementation plan before any code was written.* This is where I'd have caught a wrong architectural call (e.g. if it had proposed Postgres + a cloud signup, or TypeScript, adding setup risk against the time budget) — approving the plan, not just individual files, was the actual review checkpoint.
- **A time AI was wrong:** the first version of the backend test suite pointed Vitest at a relative SQLite path (`file:./prisma/test.db`) for the disposable test database. It failed with `Error code 14: Unable to open the database file` — Prisma resolves relative `file:` URLs against a different base than the test runner's working directory, so the path that worked for `prisma migrate dev` didn't work for the Vitest process. I noticed because the test run printed the Prisma error directly; the fix was switching to an absolute path computed once in `vitest.config.js`. A related, smaller miss: a duplicate-submission test used `.send(payload).type("form")` (urlencoded) instead of the multipart `.field()` calls the actual endpoint expects (it uses multer, which only parses `multipart/form-data`), so the first "successful" submission in that test came back `400` instead of `201` — caught by the test failure output, fixed by matching the request shape to what the endpoint actually accepts.
- **Something rejected:** early in scaffolding, `npx create-vite` and later `npx playwright install` both failed with cryptic errors (`create-vite: not found`, then a broken npm cache path). Root cause turned out to be a stray `.npmrc` in the Windows home profile directory (picked up because there was no `package.json` in this repo yet, so npm walked up the directory tree and landed on an unrelated Windows npm project two levels up). Rather than accept the workaround of just running everything from inside `server/`/`client/` and hoping it wouldn't recur, the fix was added at the repo root — a minimal `package.json` (project-boundary marker) and a project-scoped `.npmrc` overriding just the cache path — so the issue can't resurface for any future npm command run from the repo root.

## 3b. A bug found during my own review (not Claude's)

While reviewing the code, I ran the server directly on native Windows (not WSL) and hit `PrismaClientInitializationError: Prisma Client could not locate the Query Engine for runtime "windows"`. The client had only been generated under WSL, which fetches the Linux/debian query engine binary by default — Windows needs a different compiled engine. Fixed by adding `binaryTargets = ["native", "windows"]` to the `generator client` block in `schema.prisma` and re-running `npx prisma generate`, which bundles both engine binaries so the same `node_modules` works from either environment without regenerating. Small reminder that "it starts on my machine" and "it starts" aren't the same claim when the dev environment (WSL) and the actual run environment (native Windows) differ.

## 4. Verification

- **Automated:** `server/tests/testimonials.test.js` (Vitest + Supertest, 6 tests) runs against a disposable SQLite database (never touches `dev.db`) and covers: submit → appears in pending → approve → appears on the wall with the email field stripped out; a rejected testimonial never appearing on the wall *or* the widget feed; missing-field validation; invalid rating; junk/spam text rejection; duplicate (same email + same text) rejection.
- **Manual, against the real running servers (not mocked):**
  - Full P0 flow driven with `curl` directly against the backend (port 4000) and again through the actual Vite dev server proxy (port 5173) to prove the frontend's relative `/api` calls really reach the backend — submit → pending → approve → wall, and separately, submit → reject → confirmed absent from `/api/wall?limit=50`.
  - Photo upload tested with a real multipart file (a 1×1 PNG): confirmed the stored file is served back correctly at `/uploads/<name>.png`, and that a non-image file is rejected with a clean `400` instead of crashing the process.
  - Widget endpoint (`/api/widget/testimonials`) checked for the `Access-Control-Allow-Origin: *` header a third-party page would need, and `server/public/widget.js` was syntax-checked with `node --check`.
  - `npm run build` in `client/` succeeds with no errors.
  - Confirmed all three SPA routes (`/`, `/dashboard`, `/wall`) return `200` through Vite's dev-server history fallback rather than a raw 404 on direct navigation.
- **What I know is still broken or fragile / not verified:**
  - **No pixel-level browser check.** I tried to get an actual Playwright + headless-Chromium screenshot of the three pages, but the sandbox this was built in was missing shared libraries the browser binary needs (`libnspr4.so` and others) and had no passwordless `sudo` available to install them. I removed the half-working attempt rather than leave broken tooling in the repo. The UI logic was verified by driving the real API end-to-end and by reading the component code carefully, but nobody has actually looked at the rendered pixels yet — that's the first thing worth doing on a normal machine before trusting the visual design.
  - The moderation dashboard's action buttons use a plain `alert()` on failure rather than inline error UI — deliberately minimal, but it's the one interaction on the three core pages without a "proper" error state.
  - No automated frontend/component tests exist, only the backend suite.

## 5. If I had 5 more hours

1. Get a real browser screenshot pass done (on a normal machine, not this sandboxed one) and fix whatever visual issues turn up — this is the biggest unverified gap right now.
2. Swap the dashboard's `alert()` on a failed moderation action for an inline error state, consistent with the loading/empty/error pattern used everywhere else.
3. Add a small frontend test pass (React Testing Library) for the three pages' state transitions (loading → loaded → empty/error), since only the backend has automated coverage right now.
4. Add the P2 AI feature — most likely auto-suggesting a sentiment tag on submission via a free-tier model (Gemini or an OpenRouter `:free` model), surfaced as a badge in the dashboard so a moderator can triage faster.
5. Attempt the live deploy: swap SQLite for a free Postgres tier (Neon/Supabase) since SQLite's file-based storage won't survive most serverless hosts, then deploy the frontend to Vercel/Netlify and the backend to Render/Railway/Fly.
