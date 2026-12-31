import bcrypt from "bcrypt";
import { pool, query } from "./db.js";
import { migrate } from "./migrate.js";
import { todayIso } from "./dates.js";

const DEMO_EMAIL = "demo@sweety.local";
const DEMO_PASSWORD = "DemoPass123";

function shiftDate(isoDate, days) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const SAMPLE = [
  { offset: -40, slot: "morning_fasting", value: 118 },
  { offset: -40, slot: "after_breakfast", value: 162 },
  { offset: -40, slot: "after_lunch", value: 154 },
  { offset: -40, slot: "after_dinner", value: 141 },
  { offset: -35, slot: "morning_fasting", value: 109 },
  { offset: -35, slot: "after_lunch", value: 171 },
  { offset: -20, slot: "morning_fasting", value: 124 },
  { offset: -20, slot: "after_breakfast", value: 148 },
  { offset: -20, slot: "after_dinner", value: 139 },
  { offset: -8, slot: "morning_fasting", value: 112 },
  { offset: -8, slot: "after_breakfast", value: 156 },
  { offset: -8, slot: "after_lunch", value: 149 },
  { offset: -3, slot: "morning_fasting", value: 121 },
  { offset: -3, slot: "after_lunch", value: 168 },
  { offset: -1, slot: "morning_fasting", value: 115 },
  { offset: -1, slot: "after_breakfast", value: 143 },
  { offset: 0, slot: "morning_fasting", value: 108 },
  { offset: 0, slot: "after_breakfast", value: 151 },
];

await migrate();

const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
const existing = await query("SELECT id FROM users WHERE email = $1", [DEMO_EMAIL]);

let userId;
if (existing.rowCount) {
  userId = existing.rows[0].id;
  await query("UPDATE users SET name = $1, password_hash = $2 WHERE id = $3", [
    "Demo Patient",
    passwordHash,
    userId,
  ]);
  await query("DELETE FROM readings WHERE user_id = $1", [userId]);
} else {
  const inserted = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id`,
    ["Demo Patient", DEMO_EMAIL, passwordHash]
  );
  userId = inserted.rows[0].id;
}

const today = todayIso();
for (const item of SAMPLE) {
  await query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)`,
    [userId, shiftDate(today, item.offset), item.slot, item.value]
  );
}

console.log(`Seeded demo user ${DEMO_EMAIL} / ${DEMO_PASSWORD} with ${SAMPLE.length} readings.`);
await pool.end();
