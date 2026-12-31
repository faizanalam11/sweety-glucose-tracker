import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { migrate } from "./migrate.js";
import { pool } from "./db.js";
import { closeCache } from "./cache.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not set. Copy .env.example to .env.");
}

const port = Number(process.env.PORT || 4000);

await migrate();

const app = createApp();
app.listen(port, () => {
  console.log(`Sweety API listening on http://localhost:${port}`);
});

async function shutdown() {
  await closeCache();
  await pool.end();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
