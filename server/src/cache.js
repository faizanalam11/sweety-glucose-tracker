import { createClient } from "redis";

const DEFAULT_TTL_SECONDS = 300;
const RETRY_COOLDOWN_MS = 10_000;
let client = null;
let connectPromise = null;
let retryAfter = 0;
let loggedError = false;

export function reportCacheKey(userId, date, version = "0") {
  const normalized = String(version);
  return normalized === "0"
    ? `reports:${userId}:${date}`
    : `reports:${userId}:v${normalized}:${date}`;
}

function versionKey(userId) {
  return `reports:ver:${userId}`;
}

async function getReportVersion(redis, userId) {
  try {
    return (await redis.get(versionKey(userId))) ?? "0";
  } catch {
    return null;
  }
}

async function getClient() {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (Date.now() < retryAfter) return null;

  if (!client) {
    try {
      client = createClient({
        url,
        socket: {
          connectTimeout: 1000,
          reconnectStrategy: false,
        },
      });
    } catch (err) {
      retryAfter = Date.now() + RETRY_COOLDOWN_MS;
      if (!loggedError) {
        console.warn("Redis unavailable, continuing without cache:", err.message);
        loggedError = true;
      }
      return null;
    }

    client.on("error", (err) => {
      if (!loggedError) {
        console.warn("Redis unavailable, continuing without cache:", err.message);
        loggedError = true;
      }
    });
    client.on("ready", () => {
      loggedError = false;
      retryAfter = 0;
    });
  }

  if (client.isReady) return client;

  try {
    if (!connectPromise) {
      connectPromise = client.connect().finally(() => {
        connectPromise = null;
      });
    }
    await connectPromise;
    return client.isReady ? client : null;
  } catch {
    retryAfter = Date.now() + RETRY_COOLDOWN_MS;
    const failed = client;
    client = null;
    if (failed && failed.isOpen) {
      failed.disconnect().catch(() => {});
    }
    return null;
  }
}

export async function getCachedReport(userId, date) {
  const redis = await getClient();
  if (!redis) return null;
  try {
    const version = await getReportVersion(redis, userId);
    if (version === null) return null;
    const raw = await redis.get(reportCacheKey(userId, date, version));
    return raw ? { payload: JSON.parse(raw), version } : { payload: null, version };
  } catch {
    return null;
  }
}

export async function setCachedReport(userId, date, payload, version = "0", ttlSeconds = DEFAULT_TTL_SECONDS) {
  const redis = await getClient();
  if (!redis) return;
  try {
    const currentVersion = await getReportVersion(redis, userId);
    if (currentVersion === null || currentVersion !== String(version)) return;
    await redis.set(reportCacheKey(userId, date, currentVersion), JSON.stringify(payload), { EX: ttlSeconds });
  } catch {
    // Cache writes are best-effort.
  }
}

export async function invalidateUserReports(userId) {
  const redis = await getClient();
  if (!redis) return;
  try {
    await redis.incr(versionKey(userId));
  } catch {
    // Cache invalidation is best-effort.
  }
}

export async function closeCache() {
  const active = client;
  client = null;
  connectPromise = null;
  retryAfter = 0;
  if (active && active.isOpen) {
    await active.quit();
  }
}

export async function getCacheStatus() {
  if (!process.env.REDIS_URL) return "disabled";
  const redis = await getClient();
  if (!redis) return "down";
  try {
    const pong = await redis.ping();
    return pong === "PONG" ? "ok" : "down";
  } catch {
    return "down";
  }
}
