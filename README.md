# FriendFinder — Back-End (curated extract)

Curated modules from the team's shared Express back-end, focusing on my contributions: the security middleware chain, structured logging, Express 5-safe validation, the interests master-data module, activity endpoints, interest-based user discovery, and password/account security.

> **Note:** this is a portfolio extract, not a standalone runnable service — `src/server.js` references some team-built route modules (messages, friends, admin, notifications) that are deliberately not included because they were other members' work. See [`../docs/PROJECT_NOTES.md`](../docs/PROJECT_NOTES.md).

## Highlights

| Path | Purpose |
|---|---|
| `src/server.js` | Security middleware chain (Helmet/CSP, in-place Mongo sanitizer, hpp, rate limiting, CORS, body limits), pino-http logging, error handling |
| `src/middleware/validate.js` | Express 5-safe Joi validation middleware (in-place mutation) |
| `src/utils/logger.js` | pino logger — pretty in dev, JSON in production |
| `src/models/` `src/controllers/` `src/routes/` | Interests, activities, user discovery, auth flows |
| `scripts/seed-interests-from-csv.js` | Idempotent interest seeding from `interests.csv` |
| `tests/security.spec.js` | Automated verification of the hardening |
| `src/tests/` | Unit tests for discovery / user-activity logic |

Configuration template: [`.env.example`](.env.example) — no real secrets are committed.

Full security write-up: [`../docs/SECURITY_HARDENING.md`](../docs/SECURITY_HARDENING.md).
