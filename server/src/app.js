import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import readingRoutes from "./routes/readings.js";
import reportRoutes from "./routes/reports.js";
import { query } from "./db.js";
import { getCacheStatus } from "./cache.js";
import { asyncHandler } from "./middleware/asyncHandler.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("X-Frame-Options", "DENY");
    next();
  });
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/ready", asyncHandler(async (_req, res) => {
    const [dbOk, redis] = await Promise.all([
      query("SELECT 1").then(() => true).catch(() => false),
      getCacheStatus(),
    ]);

    if (!dbOk) {
      return res.status(503).json({ ok: false, db: "down", redis });
    }

    return res.json({ ok: true, db: "ok", redis });
  }));

  app.use("/api/auth", authRoutes);
  app.use("/api/readings", readingRoutes);
  app.use("/api/reports", reportRoutes);

  app.use((error, _req, res, _next) => {
    if (error?.type === "entity.parse.failed" || error?.status === 400) {
      return res.status(400).json({ error: "Invalid JSON request body." });
    }
    if (error?.type === "entity.too.large" || error?.status === 413) {
      return res.status(413).json({ error: "Request body is too large." });
    }
    console.error(error);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}
