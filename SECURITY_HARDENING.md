# Security Hardening — FriendFinder API

This document describes the security hardening I implemented on the FriendFinder Express API, the threat each control mitigates, and where it lives in the code. The full middleware chain is in [`../backend/src/server.js`](../backend/src/server.js) and is verified by [`../backend/tests/security.spec.js`](../backend/tests/security.spec.js).

## 1. Reflected / script injection & click-jacking (headers)

**Control:** `helmet` with a strict Content-Security-Policy, plus HSTS, `X-Frame-Options` and `X-Content-Type-Options`. `x-powered-by` is disabled.

**Mitigates:** inline/script injection in HTML responses, MIME sniffing, click-jacking via iframes, mixed content; enforces HTTPS.

The CSP whitelists only the origins actually used by the app (self, jsDelivr for scripts, Google Fonts for styles/fonts, Cloudinary and `data:` URIs for images).

## 2. NoSQL operator injection

**Control:** Custom in-place Mongo sanitizer (replacing `express-mongo-sanitize`, which is incompatible with Express 5).

**Mitigates:** payloads that inject Mongo operators such as `$gt`, `$ne`, `$where`, or dot-notation keys to bypass filters or escalate queries.

The sanitizer walks `req.body`, `req.params` and `req.query` recursively and **deletes** any key starting with `$` or `.`, or containing `..`. Crucially, it mutates the existing objects instead of reassigning them, which is required on Express 5 where `req.query`/`req.params` are getter-only.

## 3. HTTP parameter pollution

**Control:** `hpp`.

**Mitigates:** attacks that duplicate query keys (e.g. `?role=user&role=admin`) to confuse downstream logic.

## 4. Request floods / brute force

**Control:** `express-rate-limit` on `/api/`, with a configurable window and per-IP cap.

**Mitigates:** credential stuffing, brute-force login attempts and general request floods.

This is complemented at the account level by login lockout (see §10).

## 5. CORS abuse

**Control:** Locked-down `cors` configuration with an origin whitelist (`http://localhost:3000` in development), explicit allowed methods and headers, and credentials support.

**Mitigates:** unauthorized cross-origin web apps reading API responses via the browser.

## 6. Large-body attacks / resource exhaustion

**Control:** `express.json({ limit: "10kb" })` and a matching `urlencoded` limit.

**Mitigates:** oversized JSON bodies intended to exhaust memory/CPU.

## 7. Input tampering / invalid data

**Control:** `validate()` middleware ([`../backend/src/middleware/validate.js`](../backend/src/middleware/validate.js)) applying Joi schemas per route to `body`, `query` and `params`.

**Mitigates:** malformed types, missing required fields and unexpected keys; reduces injection surface by strictly whitelisting and coercing inputs (`allowUnknown: false`, `stripUnknown: true`, `convert: true`).

Example (activity routes): ObjectId format validation, category whitelists, ISO-date and `HH:MM` patterns, participant caps, and pagination `limit` ceilings — enforced before any controller runs.

## 8. Unsafe object reassignment bugs in Express 5

**Control:** Both the validator and the sanitizer mutate request objects in place.

**Mitigates:** crashes like `Cannot set property query of #<IncomingMessage>` caused by Express 5's getter-only request properties — ensuring the security middleware actually stays active rather than being disabled to "fix" the crash.

## 9. Observability / incident response

**Control:** `pino-http` request logging (method, URL, status, user ID, IP) with a `pino` structured logger, a centralized error handler, a logging 404 handler, and process-level `unhandledRejection` / `uncaughtException` handlers.

**Helps detect:** suspicious request patterns, 4xx/5xx spikes, and captures stack traces tied to request context for triage.

## 10. Account-level protections

**Controls:** bcrypt password hashing with salted storage (hash-on-save guard in the user model), account lockout after repeated failed logins (30-minute lock window, reset on success), and audit-log entries for authentication events. (The email-code password-reset flow in `auth-controller.js` was built by a teammate and is attributed in-file.)

**Mitigates:** offline cracking of leaked hashes and online password guessing.

## 11. Reverse-proxy awareness

**Control:** `app.set("trust proxy", 1)`.

**Mitigates:** wrong client-IP detection behind proxies (Heroku/Render/Nginx), which would otherwise weaken rate limiting and any IP-based controls.

## Verification

`backend/tests/security.spec.js` runs against a live instance and asserts that:

- security headers (CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options: nosniff`) are present on responses;
- Joi validation rejects out-of-range parameters (e.g. `limit=1000`) with `400`;
- Mongo operator payloads in query strings (e.g. `search[$ne]=x`) are stripped by the sanitizer without crashing the server.
