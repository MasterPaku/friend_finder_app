# FriendFinder — Front-End, API Integration & Security Hardening

Full-stack web application developed as part of the **EPE 321 group project** at the University of Pretoria. FriendFinder connects University of Pretoria students for spontaneous activities — users create and join activities, discover people with shared interests, chat, and manage friendships.

The application was built by a six-person team on the university's GitLab. This repository is a curated portfolio snapshot that focuses on **my contributions** to the project.

> **Project context:** This was a group software engineering project. My primary responsibilities were the **front-end GUI design and implementation**, **integration of the front-end with the back-end APIs**, **server-side security hardening and request logging**, and a substantial share of the **back-end feature work** (interests and activities, user discovery, password/account security). The repository therefore focuses on the code and design work I produced within the team.

## What I worked on

- **Front-end GUI design and setup** — the complete Vite + React + TypeScript + Tailwind interface: onboarding, discovery feed, activity cards and modals (create / edit / join / details), profile management, friends, notifications and chat surfaces.
- **Front-end ↔ back-end integration** — a typed API client layer (`lib/api.ts`), reusable data hooks (`use-activities`, `use-user`, `use-notifications`) and token-based auth utilities connecting every UI component to the Express API.
- **Security hardening of the API** — HTTP security headers (Helmet/CSP/HSTS), a custom Express 5-safe NoSQL-injection sanitizer, HTTP parameter pollution protection, rate limiting, locked-down CORS, request body size limits and strict Joi input validation. Documented in [`docs/SECURITY_HARDENING.md`](docs/SECURITY_HARDENING.md).
- **Server-side logging & observability** — structured `pino` / `pino-http` request logging with per-request context, a centralized error handler, process-level crash logging and a health endpoint.
- **Back-end features** — the Interests master-data module (model, controller, routes, CSV seeding script), activity endpoints and validation schemas, and the interest-based user discovery logic that powers the Discover feed.
- **Password & account security** — bcrypt password hashing with salted storage and account lockout after repeated failed logins.
- **UX and performance work** — user experience optimization across the UI flows, plus performance testing and optimization of the API (paginated queries, indexed lookups, capped result limits).

## System architecture

```mermaid
flowchart LR
    UI["React front-end<br/>Vite + TypeScript + Tailwind"] -->|"fetch + JWT<br/>lib/api.ts"| API["Express API<br/>Node.js"]
    API --> DB[("MongoDB<br/>Mongoose")]
    API -->|"structured logs"| LOG["pino / pino-http"]
    SEC["Security middleware<br/>helmet · CSP · sanitizer · hpp · rate-limit · CORS"] --- API
    VAL["Joi validation<br/>middleware/validate.js"] --- API
```

The front-end never talks to the database directly: every interaction goes through the typed API client, and every request into the API passes through the security middleware chain and Joi validation before reaching a controller.

## Front-end

The GUI was designed and built as a single-page React application:

- **Onboarding flow** — multi-step registration and profile setup (interests, major, year of study, bio, profile picture).
- **Discover** — a feed of people and activities matched on shared interests, with search and category filters.
- **Activities** — create, edit, join, leave and manage activities through dedicated modals, including join-request approval flows for organizers.
- **Social features** — friends list and requests, notifications, and per-activity and direct chat interfaces.
- **Design system** — Tailwind CSS with shadcn/ui (Radix primitives) building blocks, a theme token layer in `styles/globals.css`, and consistent `PascalCase` component / `handleX` event-handler conventions documented for the team.

Two stages of the front-end are preserved (see [Development notes](#development-notes)):

- [`frontend-prototype/`](frontend-prototype/) — the original GUI design and component set I created at the start of the project.
- [`frontend/`](frontend/) — the final integrated front-end, wired to the live API.

## Front-end / back-end integration

Integration is centralized rather than scattered through components:

| Layer | File(s) | Purpose |
|---|---|---|
| API client | `frontend/lib/api.ts` | Typed interfaces (`User`, `Activity`, …) and one function per endpoint |
| Data hooks | `frontend/hooks/use-*.ts` | Loading/error state, refresh logic and optimistic UI updates |
| Auth utilities | `frontend/src/utils/auth.ts` | Token storage, auth headers, session logout |

This kept components presentational and made endpoint changes a one-file edit.

## Security hardening

The API hardening I implemented (marked in `backend/src/server.js`) covers:

| Threat | Mitigation |
|---|---|
| Script injection / click-jacking / MIME sniffing | `helmet` with a strict Content-Security-Policy, HSTS, `X-Frame-Options`, `X-Content-Type-Options` |
| NoSQL operator injection (`$gt`, `$ne`, dot-keys) | Custom **in-place Mongo sanitizer** written to be safe on Express 5 getter-only `req.query`/`req.params` |
| HTTP parameter pollution | `hpp` |
| Brute force / request floods | `express-rate-limit` on `/api/` |
| CORS abuse | Locked-down origin whitelist with explicit methods/headers |
| Oversized-body resource exhaustion | `express.json({ limit: "10kb" })` and matching urlencoded limit |
| Malformed / unexpected input | `validate()` middleware + Joi schemas per route (whitelist, coerce, strip unknown keys) |
| Wrong client IPs behind proxies | `app.set("trust proxy", 1)` so rate limiting sees real IPs |

A notable engineering detail: `express-mongo-sanitize` and the Joi validator both break on Express 5 because `req.query` and `req.params` became getter-only. I replaced them with an **in-place sanitizer** and an **in-place validation middleware** (`backend/src/middleware/validate.js`) that mutate the existing objects instead of reassigning them — fixing `Cannot set property query of #<IncomingMessage>` crashes while keeping the protections active.

The hardening is verified by an automated test suite in [`backend/tests/security.spec.js`](backend/tests/security.spec.js) (security headers present, Joi limits enforced, Mongo operators stripped without crashing).

Full write-up: [`docs/SECURITY_HARDENING.md`](docs/SECURITY_HARDENING.md).

## Logging & observability

- **`pino` structured logger** (`backend/src/utils/logger.js`) — pretty-printed in development, JSON in production for log shippers, level-configurable via `LOG_LEVEL`.
- **`pino-http` request logging** — every request logged with method, URL, status, latency, requesting user ID and IP.
- **Centralized error handler** — stack traces captured with request context; a 404 handler logs unknown routes.
- **Process-level crash logs** — `unhandledRejection` and `uncaughtException` handlers.
- **`/api/health`** heartbeat endpoint for monitors (status, uptime, timestamp).

## Back-end features

### Interests module

Interests are treated as **master data** with a stable machine code and a changeable display name:

- `models/interest.js` — unique lowercase `code`, UI `name`, active flag, indexed for search.
- `controllers/interest-controller.js` — paginated, searchable `getAll`, plus an API-key-protected bulk upsert used for seeding.
- `scripts/seed-interests-from-csv.js` + `interests.csv` — repeatable seeding of the interest catalogue.

### Activities

Activity endpoints with strict Joi schemas at the route level (`routes/activity.js`): ObjectId validation, category whitelists, ISO date / `HH:MM` time patterns, participant caps and pagination limits — so controllers only ever see well-formed input.

### User discovery

The Discover feed logic (marked in `backend/src/controllers/user-controller.js`): normalizes interest values, builds a code→display-name map once per request, computes mutual-interest counts and shapes user documents for the UI, with capped, indexed queries for performance.

### Password & account security

- bcrypt hashing with salted storage (hash-on-save guard in the user model).
- Account lockout after repeated failed logins with a 30-minute lock window, reset on success.
- Audit-log entries for authentication events.

Shared files such as `auth-controller.js` and `user-controller.js` retain the original in-code author markers, so sections written by teammates (e.g. the password-reset and email-verification flows) remain clearly attributed to them.

## Testing & performance

- **Security test suite** — `backend/tests/security.spec.js` asserts headers, validation and sanitization behaviour against a running server.
- **Unit tests** — `backend/src/tests/` covers the discovery and user-activity aggregation logic with mocked Mongoose models.
- **Front-end test setup** — Vitest + Testing Library (`vitest.config.ts`, `src/setupTests.ts`).
- **Performance** — paginated endpoints with enforced `limit` caps, MongoDB indexes on interests and text search fields, one-pass interest-map building, and request-size limits to keep the API responsive under load.

## Repository structure

```text
friendfinder-portfolio/
├── README.md
├── LICENSE_NOTE.md
├── .gitignore
├── docs/
│   ├── PROJECT_NOTES.md          # scope, team context, development progression
│   └── SECURITY_HARDENING.md     # detailed threat/mitigation write-up
├── frontend/                     # final integrated front-end (Vite + React + TS + Tailwind)
│   ├── lib/api.ts                # typed API client (integration layer)
│   ├── hooks/                    # data hooks (activities, user, notifications)
│   └── src/                      # App shell, components, styles, auth utils, tests
├── frontend-prototype/           # original GUI design & component set (project start)
└── backend/                      # curated back-end modules I implemented / led
    ├── src/server.js             # security middleware chain + logging + error handling
    ├── src/middleware/validate.js# Express 5-safe Joi validation middleware
    ├── src/utils/logger.js       # pino logger configuration
    ├── src/models/               # interest, activity, user schemas
    ├── src/controllers/          # interests, activities, user discovery, auth
    ├── src/routes/               # route definitions with Joi schemas
    ├── src/tests/                # unit tests
    ├── tests/security.spec.js    # security hardening test suite
    ├── scripts/                  # interest seeding from CSV
    └── .env.example              # configuration template (no secrets committed)
```

> **Note:** `backend/` is a curated extract of the full group back-end, not a standalone runnable service — `server.js` references some team-built route modules (messages, friends, admin, notifications) that are intentionally not included here because they were other members' work.

## Running the front-end

```bash
cd frontend
npm i
npm run dev     # Vite dev server, usually http://localhost:5173
npm test        # Vitest + Testing Library
```

The front-end expects the API at `http://localhost:5000/api`.

## Technology stack

**Front-end:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), Motion, Vitest + Testing Library

**Back-end:** Node.js, Express 5, MongoDB + Mongoose, Joi, Helmet, hpp, express-rate-limit, pino / pino-http, bcrypt, JWT, Jest + Supertest, Swagger (OpenAPI annotations)

## Engineering concepts demonstrated

- component-driven UI architecture and design systems;
- typed API client design and state management with custom hooks;
- REST API design and OpenAPI documentation;
- defence-in-depth web security (headers, sanitization, validation, rate limiting, CORS);
- writing framework-version-safe middleware (Express 5 getter-only request objects);
- schema-first input validation with Joi;
- structured logging and observability;
- password storage and account-lockout design;
- database schema design, indexing and paginated queries;
- automated security, unit and integration testing;
- collaborative development with feature branches, merge requests and CI.

## Development notes

The repository preserves two front-end stages because the GUI evolved during the project:

1. **`frontend-prototype/`** — the initial interface I designed and set up: app shell, onboarding, activity cards, filters, profile and chat components, and the shadcn/ui foundation.
2. **`frontend/`** — the final integrated front-end: the same design system extended with join/edit/details flows, friends, notifications, and fully wired to the live API through the `lib/api.ts` client and data hooks.

This progression is intentionally kept because it shows the design work and the integration work separately.

## Academic context

This project was completed as part of the **EPE 321** module at the University of Pretoria in 2025, in a six-person team ("FriendFinder", Group 10). The team's full application lived on the university GitLab; this repository presents **my technical contributions** as a portfolio, not the complete course submission. Course-provided documents and assessment material are not included, and modules owned by other team members are excluded.

## Author

**Daniel Wako**

Computer Engineering
University of Pretoria
