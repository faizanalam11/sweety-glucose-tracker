import assert from "node:assert/strict";

const baseUrl = process.env.BASE_URL || "http://localhost:4000";
const email = process.env.DEMO_EMAIL || "demo@sweety.local";
const password = process.env.DEMO_PASSWORD || "DemoPass123";

async function fetchJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, options);
  const data = await res.json().catch(() => ({}));
  assert.ok(res.ok, `${options.method || "GET"} ${path} failed with ${res.status}: ${data.error || ""}`);
  return data;
}

const health = await fetchJson("/api/health");
assert.equal(health.ok, true);

const ready = await fetchJson("/api/ready");
assert.equal(ready.ok, true);
assert.equal(ready.db, "ok");

const login = await fetchJson("/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
assert.ok(login.token, "Expected JWT token from login");

const authHeaders = { Authorization: `Bearer ${login.token}` };

const readings = await fetchJson("/api/readings?page=1&limit=5", { headers: authHeaders });
assert.ok(Array.isArray(readings.readings), "Expected readings array");
assert.ok(readings.pagination, "Expected pagination metadata");

const reports = await fetchJson("/api/reports", { headers: authHeaders });
assert.ok(reports.daily && reports.monthToDate && reports.previousMonth, "Expected all report sections");

console.log(
  `Smoke test passed against ${baseUrl} (${readings.pagination.total} total readings, redis: ${ready.redis}).`
);
