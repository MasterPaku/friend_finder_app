# Project Notes

## Scope

This repository presents my portion of the FriendFinder group project (EPE 321, University of Pretoria, 2025).

FriendFinder was built by a six-person team covering front-end, back-end, middleware, database, security and project coordination. The full application was developed on the university GitLab across several repositories (frontend, backend, authentication).

My areas of responsibility within the team:

- front-end GUI design and implementation (full interface);
- integration of front-end components with the back-end APIs;
- server-side security hardening (see `SECURITY_HARDENING.md`);
- server-side request logging and error handling;
- back-end features: interests master data, activity endpoints and validation, interest-based user discovery;
- password and account security (hashing, account lockout);
- user experience optimization, performance testing and optimization.

## What is (and is not) included

- `frontend/` and `frontend-prototype/` are included in full — the GUI was my area.
- `backend/` is a **curated extract**: it contains the modules I implemented or contributed heavily to. Team-owned modules (direct messaging, friends management internals, admin tooling, notifications service, WebSocket server, message encryption) are deliberately excluded, so `server.js` references some routes that are not present in this snapshot.
- No environment files or secrets are committed; `backend/.env.example` documents the expected configuration.
- Where the original codebase carried author markers, they are preserved (e.g. the security middleware block in `src/server.js` and the discovery logic in `src/controllers/user-controller.js`).
- A few sections inside shared files are marked as teammates' work (e.g. the password-reset / email-verification flows and profile-picture upload, marked "Michael de Greeve"). They are retained only so the files remain complete and readable; the markers make the authorship boundaries explicit.

## Development progression

### 1. GUI prototype

`frontend-prototype/` contains the original front-end I designed and set up at project start:

- Vite + React + TypeScript + Tailwind foundation;
- shadcn/ui (Radix) component library integration;
- app shell (`App.tsx`) with tab navigation;
- onboarding screen, activity cards, create-activity modal, filter bar, header, profile modal, user cards and chat interface;
- theme tokens and global styles.

### 2. Integrated front-end

`frontend/` is the final application UI. It extends the prototype's design system with:

- activity details / edit / join-request flows;
- discover feed, friends modal, notifications modal, my-activities management;
- a typed API client (`lib/api.ts`) as the single integration point with the Express API;
- data hooks (`hooks/use-activities.ts`, `use-user.ts`, `use-notifications.ts`) handling fetch state and refresh;
- JWT auth utilities (`src/utils/auth.ts`);
- a Vitest + Testing Library test setup.

### 3. Back-end hardening and features

The back-end work landed in the team's shared backend repository. The curated modules here show:

- the security middleware chain and logging pipeline in `src/server.js`;
- the Express 5-safe Joi validation middleware (`src/middleware/validate.js`);
- interests as master data (model + controller + routes + CSV seeder);
- activity routes with strict Joi schemas;
- interest-based user discovery in `src/controllers/user-controller.js`;
- password hashing, account lockout and reset flows in the auth controller and user model;
- the security test suite (`tests/security.spec.js`) and unit tests (`src/tests/`).

## Important implementation details

### Express 5 compatibility

Express 5 made `req.query` and `req.params` getter-only, which crashes middleware that reassigns them (including `express-mongo-sanitize` and naive Joi wrappers). Both the sanitizer and the validator were written to **mutate in place**: existing keys are deleted and validated values copied back onto the same object, so the security layer works without `Cannot set property query of #<IncomingMessage>` errors.

### Interests as master data

Interests use a stable lowercase `code` (safe to store on users and match against) separate from the display `name` (safe to rename). Seeding is idempotent: the CSV seeder bulk-upserts by `code`, so it can be re-run without duplicating data.

### Discovery matching

The discover endpoint normalizes interest values (`trim → lowercase → underscores`), builds a code→name map once per request, and computes mutual-interest counts against the current user — with `limit` caps and indexes (`interests`, text index on `name`/`major`) to keep the query fast.

## Portfolio note

Some configuration values, collection names and route shapes are specific to the original group project and its assessment requirements. The code is presented primarily as evidence of engineering capability and design experience rather than as a general-purpose application.
