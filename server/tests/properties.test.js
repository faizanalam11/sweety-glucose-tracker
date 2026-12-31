import test from "node:test";
import assert from "node:assert/strict";
import { checkDayConstraints, parseGlucoseValue } from "../src/validation.js";
import { isIsoDate, previousMonthRange, startOfMonth } from "../src/dates.js";
import { summarizeReadings } from "../src/reports.js";
import { buildPaginationMeta, parsePagination } from "../src/pagination.js";
import { SLOT_IDS } from "../src/slots.js";

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function shuffle(rng, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, 0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

test("property: parseGlucoseValue accepts every integer in [40, 600] and rejects all invalid inputs", () => {
  const rng = mulberry32(0x5eed1234);

  for (let v = 40; v <= 600; v += 1) {
    assert.deepEqual(parseGlucoseValue(v), { value: v });
    assert.deepEqual(parseGlucoseValue(` ${v} `), { value: v });
  }

  for (let i = 0; i < 200; i += 1) {
    const low = randInt(rng, -5000, 39);
    const high = randInt(rng, 601, 10000);
    assert.equal(parseGlucoseValue(low).error, "Value must be between 40 and 600 mg/dl.");
    assert.equal(parseGlucoseValue(high).error, "Value must be between 40 and 600 mg/dl.");

    const base = randInt(rng, 40, 599);
    const frac = 0.01 + rng() * 0.98;
    const dec = Number((base + frac).toFixed(2));
    if (!Number.isInteger(dec)) {
      assert.equal(parseGlucoseValue(dec).error, "Value must be between 40 and 600 mg/dl.");
    }
  }

  const fuzzInputs = [
    "", null, undefined, "NaN", "Infinity", "-Infinity", "1e3", "100px", "abc",
    " 120 ", "40.0", "600.0", {}, [], true, false,
  ];
  for (const input of fuzzInputs) {
    const result = parseGlucoseValue(input);
    const ok = typeof result.value === "number" && Number.isInteger(result.value) && result.value >= 40 && result.value <= 600;
    const err = typeof result.error === "string" && result.error.length > 0;
    assert.ok(ok || err, `Unexpected parseGlucoseValue result for ${JSON.stringify(input)}`);
  }
});

test("property: previousMonthRange always yields a valid prior full calendar month", () => {
  const rng = mulberry32(0x12345678);
  const edgeDates = ["2024-02-29", "2024-03-01", "2025-01-01", "2026-10-15", "2026-12-31"];
  const samples = [...edgeDates];

  for (let i = 0; i < 300; i += 1) {
    const year = randInt(rng, 1970, 2099);
    const month = randInt(rng, 1, 12);
    const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const day = randInt(rng, 1, maxDay);
    samples.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }

  for (const date of samples) {
    assert.equal(isIsoDate(date), true, `Expected valid ISO date: ${date}`);
    const monthStart = startOfMonth(date);
    const { start, end } = previousMonthRange(date);

    assert.equal(isIsoDate(start), true);
    assert.equal(isIsoDate(end), true);
    assert.ok(start.endsWith("-01"), `Expected start on 1st of month: ${start}`);
    assert.ok(start <= end, `Expected start <= end: ${start} .. ${end}`);
    assert.ok(end < monthStart, `Expected end < monthStart: ${end} < ${monthStart}`);

    const [ey, em, ed] = end.split("-").map(Number);
    const lastDay = new Date(Date.UTC(ey, em, 0)).getUTCDate();
    assert.equal(ed, lastDay, `Expected end on last day of month: ${end}`);
  }
});

test("property: summarizeReadings maintains bounds, 1-decimal rounding, and permutation invariance", () => {
  const rng = mulberry32(0xabcdef01);

  for (let i = 0; i < 200; i += 1) {
    const len = randInt(rng, 1, 60);
    const readings = Array.from({ length: len }, () => ({ value: randInt(rng, 40, 600) }));
    const summary = summarizeReadings(readings);
    const shuffledSummary = summarizeReadings(shuffle(rng, readings));

    assert.equal(summary.empty, false);
    assert.equal(summary.count, len);
    assert.ok(summary.lowest >= 40 && summary.highest <= 600);
    assert.ok(summary.lowest <= summary.average && summary.average <= summary.highest);
    assert.equal(Math.round(summary.average * 10) / 10, summary.average);
    assert.deepEqual(summary, shuffledSummary);
  }
});

test("property: checkDayConstraints blocks duplicate slots and allows editing into own slot", () => {
  const rng = mulberry32(0xdeadbeef);

  for (let i = 0; i < 200; i += 1) {
    const chosen = shuffle(rng, SLOT_IDS).slice(0, randInt(rng, 0, 4));
    const existing = chosen.map((slot, idx) => ({ id: idx + 1, slot }));
    const targetSlot = SLOT_IDS[randInt(rng, 0, SLOT_IDS.length - 1)];

    const addResult = checkDayConstraints({ existingForDate: existing, slot: targetSlot });
    if (chosen.includes(targetSlot)) {
      assert.ok(addResult.error, `Expected error adding duplicate slot ${targetSlot}`);
    } else {
      assert.equal(addResult.error, undefined);
    }

    if (existing.length > 0) {
      const own = existing[randInt(rng, 0, existing.length - 1)];
      const editOwn = checkDayConstraints({
        existingForDate: existing,
        slot: own.slot,
        editingId: own.id,
      });
      assert.equal(editOwn.error, undefined);
    }
  }
});

test("property: pagination parsing and metadata stay consistent across random inputs", () => {
  const rng = mulberry32(0x0f0f0f0f);

  for (let i = 0; i < 200; i += 1) {
    const page = randInt(rng, 1, 20);
    const limit = randInt(rng, 1, 100);
    const total = randInt(rng, 0, 500);

    const parsed = parsePagination({ page: String(page), limit: String(limit) });
    assert.deepEqual(parsed, { page, limit, offset: (page - 1) * limit });

    const meta = buildPaginationMeta({ page, limit, total });
    assert.ok(meta.totalPages >= 1);
    assert.equal(meta.hasPrev, page > 1);
    assert.equal(meta.hasNext, page * limit < total);
  }
});
