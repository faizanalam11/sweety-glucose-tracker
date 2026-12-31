import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { isIsoDate, previousMonthRange, startOfMonth, todayIso } from "../dates.js";
import { getCachedReport, setCachedReport } from "../cache.js";
import { summarizeReadings } from "../reports.js";
import { SLOT_ORDER_SQL, slotLabel } from "../slots.js";

const router = Router();
router.use(requireAuth);

async function loadRange(userId, start, end) {
  const result = await query(
    `SELECT id, reading_date::text AS reading_date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date, ${SLOT_ORDER_SQL}`,
    [userId, start, end]
  );

  return result.rows.map((row) => ({
    id: row.id,
    date: String(row.reading_date).slice(0, 10),
    slot: row.slot,
    slotLabel: slotLabel(row.slot),
    value: row.value,
  }));
}

router.get("/", asyncHandler(async (req, res) => {
  const rawDate = req.query.date;
  if (rawDate !== undefined && typeof rawDate !== "string") {
    return res.status(400).json({ error: "Please enter a valid date." });
  }
  const date = rawDate || todayIso();
  if (!isIsoDate(date)) {
    return res.status(400).json({ error: "Please enter a valid date." });
  }

  const cacheEntry = await getCachedReport(req.user.id, date);
  if (cacheEntry?.payload) {
    res.set("X-Cache", "HIT");
    return res.json(cacheEntry.payload);
  }

  const monthStart = startOfMonth(date);
  const previous = previousMonthRange(date);

  const [dailyReadings, mtdReadings, monthlyReadings] = await Promise.all([
    loadRange(req.user.id, date, date),
    loadRange(req.user.id, monthStart, date),
    loadRange(req.user.id, previous.start, previous.end),
  ]);

  const payload = {
    date,
    daily: {
      start: date,
      end: date,
      ...summarizeReadings(dailyReadings),
      readings: dailyReadings,
    },
    monthToDate: {
      start: monthStart,
      end: date,
      ...summarizeReadings(mtdReadings),
      readings: mtdReadings,
    },
    previousMonth: {
      start: previous.start,
      end: previous.end,
      ...summarizeReadings(monthlyReadings),
      readings: monthlyReadings,
    },
  };

  if (cacheEntry) {
    await setCachedReport(req.user.id, date, payload, cacheEntry.version);
  }
  res.set("X-Cache", "MISS");
  return res.json(payload);
}));

export default router;
