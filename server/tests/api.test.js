import test, { after, before, describe } from "node:test";
import assert from "node:assert/strict";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "../src/app.js";
import { closeCache, invalidateUserReports } from "../src/cache.js";
import { pool, query } from "../src/db.js";
import { migrate } from "../src/migrate.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "test-jwt-secret";
}

const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const emailA = `sweety-test-a-${runId}@test.local`;
const emailB = `sweety-test-b-${runId}@test.local`;
const password = "TestPassword123";
const createdUserIds = [];

let server;
let baseUrl;
let tokenA;
let tokenB;

async function req(urlPath, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
}

before(async () => {
  await migrate();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => resolve());
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  for (const id of createdUserIds) {
    await invalidateUserReports(id);
    await query("DELETE FROM users WHERE id = $1", [id]);
  }
  await new Promise((resolve) => server.close(() => resolve()));
  await closeCache();
  await pool.end();
});

describe("API integration", () => {
  test("health and readiness endpoints respond ok", async () => {
    const res = await req("/api/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, { ok: true });

    const ready = await req("/api/ready");
    assert.equal(ready.status, 200);
    assert.equal(ready.data.ok, true);
    assert.equal(ready.data.db, "ok");
    assert.ok(["ok", "disabled", "down"].includes(ready.data.redis));
  });

  test("register, duplicate check, login, and /me enforce auth rules", async () => {
    const regA = await req("/api/auth/register", {
      method: "POST",
      body: { name: "Test A", email: emailA, password },
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.data.token);
    assert.equal(regA.data.user.password_hash, undefined);
    createdUserIds.push(regA.data.user.id);
    tokenA = regA.data.token;

    const regB = await req("/api/auth/register", {
      method: "POST",
      body: { name: "Test B", email: emailB, password },
    });
    assert.equal(regB.status, 201);
    createdUserIds.push(regB.data.user.id);
    tokenB = regB.data.token;

    const dup = await req("/api/auth/register", {
      method: "POST",
      body: { name: "Dup", email: emailA, password },
    });
    assert.equal(dup.status, 409);

    const badLogin = await req("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password: "WrongPassword" },
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await req("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password },
    });
    assert.equal(goodLogin.status, 200);

    assert.equal((await req("/api/auth/me")).status, 401);
    assert.equal((await req("/api/auth/me", { token: "bad.token.here" })).status, 401);

    const me = await req("/api/auth/me", { token: tokenA });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, emailA);

    const objReg = await req("/api/auth/register", {
      method: "POST",
      body: { name: {}, email: "obj@test.local", password: {} },
    });
    assert.equal(objReg.status, 400);

    const wsReg = await req("/api/auth/register", {
      method: "POST",
      body: { name: "WS", email: "ws@test.local", password: "      " },
    });
    assert.equal(wsReg.status, 400);

    const objLogin = await req("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password: { hacked: true } },
    });
    assert.equal(objLogin.status, 400);

    const badJson = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(badJson.status, 400);
    assert.deepEqual(await badJson.json(), { error: "Invalid JSON request body." });
  });

  test("readings CRUD enforces chronological slot order, validation, pagination, and user isolation", async () => {
    const date = "2026-10-15";

    const badVal = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "morning_fasting", value: 20 },
    });
    assert.equal(badVal.status, 400);
    assert.equal(badVal.data.error, "Value must be between 40 and 600 mg/dl.");

    const future = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date: "2099-01-01", slot: "morning_fasting", value: 110 },
    });
    assert.equal(future.status, 400);
    assert.equal(future.data.error, "Date cannot be in the future.");

    const dinner = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "after_dinner", value: 140 },
    });
    assert.equal(dinner.status, 201);

    const morning = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "morning_fasting", value: 100 },
    });
    assert.equal(morning.status, 201);

    const lunch = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "after_lunch", value: 160 },
    });
    assert.equal(lunch.status, 201);

    const breakfast = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "after_breakfast", value: 120 },
    });
    assert.equal(breakfast.status, 201);

    const dupSlot = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "after_lunch", value: 155 },
    });
    assert.equal(dupSlot.status, 400);
    assert.equal(dupSlot.data.error, "You already have an After lunch reading for this date.");

    const list = await req(`/api/readings?date=${date}`, { token: tokenA });
    assert.equal(list.status, 200);
    assert.deepEqual(
      list.data.readings.map((r) => r.slot),
      ["morning_fasting", "after_breakfast", "after_lunch", "after_dinner"]
    );

    const page1 = await req(`/api/readings?date=${date}&page=1&limit=2`, { token: tokenA });
    assert.equal(page1.data.readings.length, 2);
    assert.deepEqual(page1.data.pagination, {
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2,
      hasNext: true,
      hasPrev: false,
    });

    assert.equal(
      (await req("/api/readings/abc", { method: "PUT", token: tokenA, body: { value: 110 } })).status,
      400
    );
    assert.equal(
      (await req("/api/readings/abc", { method: "DELETE", token: tokenA })).status,
      400
    );

    const bList = await req(`/api/readings?date=${date}`, { token: tokenB });
    assert.equal(bList.data.readings.length, 0);
    assert.equal(
      (await req(`/api/readings/${lunch.data.reading.id}`, { method: "PUT", token: tokenB, body: { value: 130 } })).status,
      404
    );
    assert.equal(
      (await req(`/api/readings/${lunch.data.reading.id}`, { method: "DELETE", token: tokenB })).status,
      404
    );

    const report = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(report.status, 200);
    assert.equal(report.data.daily.count, 4);
    assert.equal(report.data.daily.lowest, 100);
    assert.equal(report.data.daily.highest, 160);
    assert.equal(report.data.daily.average, 130);
    assert.equal(report.data.previousMonth.empty, true);
    assert.equal(report.data.previousMonth.start, "2026-09-01");
    assert.equal(report.data.previousMonth.end, "2026-09-30");

    const updated = await req(`/api/readings/${lunch.data.reading.id}`, {
      method: "PUT",
      token: tokenA,
      body: { value: 180 },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.reading.value, 180);

    const deleted = await req(`/api/readings/${dinner.data.reading.id}`, {
      method: "DELETE",
      token: tokenA,
    });
    assert.equal(deleted.status, 200);
    assert.deepEqual(deleted.data, { ok: true });
  });

  test("redis report cache serves HIT and invalidates on POST, PUT, and DELETE", async (t) => {
    const ready = await req("/api/ready");
    if (!process.env.REDIS_URL || ready.data.redis !== "ok") {
      t.skip("Redis not enabled or unreachable");
      return;
    }

    const date = "2026-08-10";
    const miss1 = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(miss1.status, 200);
    assert.equal(miss1.headers.get("x-cache"), "MISS");
    assert.equal(miss1.data.daily.count, 0);

    const hit1 = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(hit1.status, 200);
    assert.equal(hit1.headers.get("x-cache"), "HIT");
    assert.deepEqual(hit1.data, miss1.data);

    const created = await req("/api/readings", {
      method: "POST",
      token: tokenA,
      body: { date, slot: "morning_fasting", value: 112 },
    });
    assert.equal(created.status, 201);

    const missAfterPost = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(missAfterPost.headers.get("x-cache"), "MISS");
    assert.equal(missAfterPost.data.daily.count, 1);

    const hit2 = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(hit2.headers.get("x-cache"), "HIT");

    const updated = await req(`/api/readings/${created.data.reading.id}`, {
      method: "PUT",
      token: tokenA,
      body: { value: 125 },
    });
    assert.equal(updated.status, 200);

    const missAfterPut = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(missAfterPut.headers.get("x-cache"), "MISS");
    assert.equal(missAfterPut.data.daily.average, 125);

    const removed = await req(`/api/readings/${created.data.reading.id}`, {
      method: "DELETE",
      token: tokenA,
    });
    assert.equal(removed.status, 200);

    const missAfterDelete = await req(`/api/reports?date=${date}`, { token: tokenA });
    assert.equal(missAfterDelete.headers.get("x-cache"), "MISS");
    assert.equal(missAfterDelete.data.daily.count, 0);
  });
});
