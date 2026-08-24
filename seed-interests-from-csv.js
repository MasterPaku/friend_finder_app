// scripts/seed-interests-from-csv.js
// Run with: npm run seed:interests -- interests.csv

const fs = require("fs");
const http = require("http");

const CSV_PATH = process.argv[2] || "interests.csv";
const API_URL = process.env.API_URL || "http://localhost:5000";
const API_KEY = process.env.MASTER_API_KEY || "MyUltraSecretKey123";

// Tiny CSV parser (no quoted commas)
function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines.shift().split(",").map(h => h.trim());
  return lines.map(line => {
    const cols = line.split(",").map(c => c.trim());
    const row = {};
    headers.forEach((h, i) => (row[h] = cols[i] ?? ""));
    return row;
  });
}

function toBoolean(val) {
  if (typeof val === "boolean") return val;
  if (!val) return false;
  const s = String(val).toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

(async () => {
  try {
    const csv = fs.readFileSync(CSV_PATH, "utf8");
    const raw = parseCsv(csv);

    const items = raw.map(r => ({
      code: String(r.code || "").toLowerCase().replace(/\s+/g, "_"),
      name: r.name || "",
      description: r.description || "",
      isActive: toBoolean(r.isActive),
    })).filter(i => i.code && i.name);

    const payload = JSON.stringify({ items });

    const url = new URL("/api/interest/seed", API_URL);
    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "Content-Length": Buffer.byteLength(payload),
      },
    };

    const req = http.request(url, options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        console.log("Status:", res.statusCode);
        console.log("Body:", body);
      });
    });

    req.on("error", (err) => console.error("Request error:", err));
    req.write(payload);
    req.end();
  } catch (e) {
    console.error("Failed:", e.message);
    process.exit(1);
  }
})();
