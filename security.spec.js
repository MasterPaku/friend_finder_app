
const { describe, it, expect, beforeAll } = require("@jest/globals");

// Helper to GET with optional headers
async function get(path, headers = {}) {
  const res = await fetch(`http://localhost:5000${path}`, { headers });
  const text = await res.text().catch(() => "");
  // Try parse JSON if possible
  let body = text;
  try { body = JSON.parse(text); } catch (_) {}
  return { res, body };
}

// Helper to POST JSON with optional headers
async function post(path, payload, headers = {}) {
  const res = await fetch(`http://localhost:5000${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  const text = await res.text().catch(() => "");
  let body = text;
  try { body = JSON.parse(text); } catch (_) {}
  return { res, body };
}

describe("Security: baseline", () => {
  it("GET /api/health returns 200 with heartbeat and secure headers", async () => {
    const { res, body } = await get("/api/health");

    expect(res.status).toBe(200);
    expect(body).toHaveProperty("status", "ok");
    expect(body).toHaveProperty("uptime");
    expect(body).toHaveProperty("timestamp");

    // Helmet / security headers present
    const csp = res.headers.get("content-security-policy");
    const xcto = res.headers.get("x-content-type-options");
    const xfo = res.headers.get("x-frame-options");
    const hsts = res.headers.get("strict-transport-security");
    expect(csp).toBeTruthy();
    expect(xcto).toBe("nosniff");
    expect(xfo).toBeTruthy(); // e.g., SAMEORIGIN
    expect(hsts).toBeTruthy();
  });
});

describe("Security: validation + sanitizer", () => {
  it("rejects limit above max with 400 (Joi validation engaged)", async () => {
    // your /api/interest/getAll caps limit at 100 via Joi
    const { res, body } = await get("/api/interest/getAll?limit=1000");
    expect(res.status).toBe(400);
    // generic message from validate middleware
    expect(body).toHaveProperty("message");
  });

  it("sanitizes Mongo operators in query params without crashing", async () => {
    // search[$ne] should be dropped by the in-place sanitizer
    const { res, body } = await get("/api/interest/getAll?search[$ne]=x&limit=10");
    // Should not 500; either 200 OK (preferred) or 400 if further validation fails
    expect([200, 400]).toContain(res.status);
    if (res.status === 200) {
      expect(body).toHaveProperty("items");
      expect(Array.isArray(body.items)).toBe(true);
    } else {
      // If validation complains for other reasons, ensure it's a validation error not a crash
      expect(body).toHaveProperty("message");
    }
  });
});

describe("Security: request size limits", () => {
  it("returns 413 for payloads larger than 10KB on JSON endpoints", async () => {
    // Build ~11KB string
    const big = "x".repeat(11 * 1024);
    const { res } = await post("/api/auth/register", { email: big, password: "p@ssw0rd!" });
    // Express json({ limit: "10kb" }) should 413 Payload Too Large
    expect([413, 400]).toContain(res.status);
    // Some setups emit 400; accept either 413 or 400 as long as not 200/500.
  });
});

describe("Security: CORS", () => {
  it("sets Access-Control-Allow-Origin for whitelisted origin", async () => {
    const origin = "http://localhost:3000";
    const { res } = await get("/api/health", { Origin: origin });
    const allow = res.headers.get("access-control-allow-origin");
    expect(allow).toBe(origin);
  });

  it("does not reflect arbitrary origins", async () => {
    const badOrigin = "http://evil.example.com";
    const { res } = await get("/api/health", { Origin: badOrigin });
    const allow = res.headers.get("access-control-allow-origin");
    // Should be null or your known origin (CORS middleware varies by config)
    expect([null, "http://localhost:3000"]).toContain(allow);
  });
});

describe("Security: rate limiting (optional)", () => {
  // This test only runs meaningfully if you set RATE_LIMIT_MAX low at runtime.
  // e.g., set RATE_LIMIT_MAX=2 before starting the server for this test.
  const maybeIt = process.env.TEST_RATE_LIMIT === "1" ? it : it.skip;

  maybeIt("returns 429 after exceeding configured rate limit", async () => {
    // Make 3 quick calls to the same endpoint
    let r1 = await get("/api/health");
    let r2 = await get("/api/health");
    let r3 = await get("/api/health");

    // Expect 429 Too Many Requests on the last one
    // Some rate-limiters may 429 on the second already if RATE_LIMIT_MAX=1
    expect([200, 429]).toContain(r1.res.status);
    expect([200, 429]).toContain(r2.res.status);
    expect([429]).toContain(r3.res.status);
  });
});
