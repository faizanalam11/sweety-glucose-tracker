import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { checkDayConstraints, validateReadingInput } from "../validation.js";
import { isIsoDate } from "../dates.js";
import { parseStrictInt } from "../numbers.js";
import { invalidateUserReports } from "../cache.js";
import { buildPaginationMeta, parsePagination } from "../pagination.js";
import { SLOT_ORDER_SQL } from "../slots.js";

const router = Router();
router.use(requireAuth);

const MAX_PG_INT = 2147483647;

function parseReadingId(raw) {
  return parseStrictInt(raw, { min: 1, max: MAX_PG_INT });
}

function serialize(row) {
  return {
    id: row.id,
    date: String(row.reading_date).slice(0, 10),
    slot: row.slot,
    value: row.value,
  };
}

async function readingsForDate(userId, date) {
  const result = await query(
    `SELECT id, reading_date::text AS reading_date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER_SQL}`,
    [userId, date]
  );
  return result.rows.map(serialize);
}

router.get("/", asyncHandler(async (req, res) => {
  const rawDate = req.query.date;
  if (rawDate !== undefined && typeof rawDate !== "string") {
    return res.status(400).json({ error: "Please enter a valid date." });
  }
  const date = rawDate || null;
  if (date && !isIsoDate(date)) {
    return res.status(400).json({ error: "Please enter a valid date." });
  }

  const pagination = parsePagination(req.query);
  if (pagination.error) {
    return res.status(400).json({ error: pagination.error });
  }

  const whereClause = date ? "WHERE user_id = $1 AND reading_date = $2" : "WHERE user_id = $1";
  const filterParams = date ? [req.user.id, date] : [req.user.id];
  const limitParam = `$${filterParams.length + 1}`;
  const offsetParam = `$${filterParams.length + 2}`;

  const [countResult, result] = await Promise.all([
    query(`SELECT COUNT(*)::int AS total FROM readings ${whereClause}`, filterParams),
    query(
      `SELECT id, reading_date::text AS reading_date, slot, value
       FROM readings
       ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...filterParams, pagination.limit, pagination.offset]
    ),
  ]);

  const total = countResult.rows[0]?.total ?? 0;

  return res.json({
    readings: result.rows.map(serialize),
    pagination: buildPaginationMeta({
      page: pagination.page,
      limit: pagination.limit,
      total,
    }),
  });
}));

router.post("/", asyncHandler(async (req, res) => {
  const parsed = validateReadingInput(req.body || {});
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const existing = await readingsForDate(req.user.id, parsed.date);
  const constraints = checkDayConstraints({ existingForDate: existing, slot: parsed.slot });
  if (constraints.error) return res.status(400).json({ error: constraints.error });

  try {
    const inserted = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date::text AS reading_date, slot, value`,
      [req.user.id, parsed.date, parsed.slot, parsed.value]
    );
    await invalidateUserReports(req.user.id);
    return res.status(201).json({ reading: serialize(inserted.rows[0]) });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(400).json({
        error: checkDayConstraints({ existingForDate: existing, slot: parsed.slot }).error
          || `You already have a reading for this slot on this date.`,
      });
    }
    throw error;
  }
}));

router.put("/:id", asyncHandler(async (req, res) => {
  const id = parseReadingId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Reading not found." });
  }

  const current = await query(
    "SELECT id, reading_date::text AS reading_date, slot, value FROM readings WHERE id = $1 AND user_id = $2",
    [id, req.user.id]
  );
  if (!current.rowCount) {
    return res.status(404).json({ error: "Reading not found." });
  }

  const parsed = validateReadingInput({
    date: req.body?.date ?? serialize(current.rows[0]).date,
    slot: req.body?.slot ?? current.rows[0].slot,
    value: req.body?.value,
  });
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const existing = await readingsForDate(req.user.id, parsed.date);
  const constraints = checkDayConstraints({
    existingForDate: existing,
    slot: parsed.slot,
    editingId: id,
  });
  if (constraints.error) return res.status(400).json({ error: constraints.error });

  try {
    const updated = await query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date::text AS reading_date, slot, value`,
      [parsed.date, parsed.slot, parsed.value, id, req.user.id]
    );
    await invalidateUserReports(req.user.id);
    return res.json({ reading: serialize(updated.rows[0]) });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(400).json({
        error: `You already have a reading for this slot on this date.`,
      });
    }
    throw error;
  }
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  const id = parseReadingId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Reading not found." });
  }
  const deleted = await query(
    "DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, req.user.id]
  );
  if (!deleted.rowCount) {
    return res.status(404).json({ error: "Reading not found." });
  }
  await invalidateUserReports(req.user.id);
  return res.json({ ok: true });
}));

export default router;
