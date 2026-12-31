import test from "node:test";
import assert from "node:assert/strict";
import { checkDayConstraints, parseGlucoseValue, validateReadingInput } from "../src/validation.js";
import { previousMonthRange, startOfMonth } from "../src/dates.js";
import { summarizeReadings } from "../src/reports.js";
import { buildPaginationMeta, parsePagination } from "../src/pagination.js";
import { getCachedReport, reportCacheKey } from "../src/cache.js";
import { SLOT_ORDER_SQL, slotOrder } from "../src/slots.js";

test("glucose value is required", () => {
  assert.equal(parseGlucoseValue("").error, "Please enter a glucose value.");
  assert.equal(parseGlucoseValue(null).error, "Please enter a glucose value.");
});

test("glucose value must be a whole number between 40 and 600", () => {
  assert.equal(parseGlucoseValue(39).error, "Value must be between 40 and 600 mg/dl.");
  assert.equal(parseGlucoseValue(601).error, "Value must be between 40 and 600 mg/dl.");
  assert.equal(parseGlucoseValue(110.5).error, "Value must be between 40 and 600 mg/dl.");
  assert.equal(parseGlucoseValue(110).value, 110);
});

test("date cannot be in the future", () => {
  const result = validateReadingInput(
    { date: "2026-12-31", slot: "after_lunch", value: 140 },
    { now: new Date(2026, 11, 30) }
  );
  assert.equal(result.error, "Date cannot be in the future.");
});

test("only one reading per slot per day", () => {
  const result = checkDayConstraints({
    existingForDate: [{ id: 1, slot: "after_lunch" }],
    slot: "after_lunch",
  });
  assert.equal(result.error, "You already have an After lunch reading for this date.");
});

test("maximum 4 readings per day", () => {
  const result = checkDayConstraints({
    existingForDate: [
      { id: 1, slot: "morning_fasting" },
      { id: 2, slot: "after_breakfast" },
      { id: 3, slot: "after_lunch" },
      { id: 4, slot: "after_dinner" },
    ],
    slot: "morning_fasting",
  });
  assert.equal(result.error, "You already have a Morning (fasting) reading for this date.");
});

test("report date ranges match the assignment example", () => {
  assert.equal(startOfMonth("2026-10-15"), "2026-10-01");
  assert.deepEqual(previousMonthRange("2026-10-15"), {
    start: "2026-09-01",
    end: "2026-09-30",
  });
});

test("report summary uses highest, lowest, average to 1 decimal, and count", () => {
  const summary = summarizeReadings([{ value: 100 }, { value: 151 }, { value: 120 }]);
  assert.equal(summary.count, 3);
  assert.equal(summary.highest, 151);
  assert.equal(summary.lowest, 100);
  assert.equal(summary.average, 123.7);
  assert.equal(summarizeReadings([]).empty, true);
});

test("slots sort chronologically with unknown slots last", () => {
  const input = ["after_dinner", "after_lunch", "morning_fasting", "unknown_slot", "after_breakfast"];
  const sorted = [...input].sort((a, b) => slotOrder(a) - slotOrder(b));
  assert.deepEqual(sorted, [
    "morning_fasting",
    "after_breakfast",
    "after_lunch",
    "after_dinner",
    "unknown_slot",
  ]);
  assert.equal(
    SLOT_ORDER_SQL,
    "CASE slot WHEN 'morning_fasting' THEN 1 WHEN 'after_breakfast' THEN 2 WHEN 'after_lunch' THEN 3 WHEN 'after_dinner' THEN 4 ELSE 5 END"
  );
});

test("pagination parses defaults, offsets, and rejects invalid inputs", () => {
  assert.deepEqual(parsePagination({}), { page: 1, limit: 20, offset: 0 });
  assert.deepEqual(parsePagination({ page: "2", limit: "5" }), { page: 2, limit: 5, offset: 5 });
  assert.equal(parsePagination({ page: "0" }).error, "Page must be a positive whole number.");
  assert.equal(parsePagination({ page: "abc" }).error, "Page must be a positive whole number.");
  assert.equal(parsePagination({ limit: "101" }).error, "Limit must be a whole number between 1 and 100.");
  assert.equal(parsePagination({ limit: "-1" }).error, "Limit must be a whole number between 1 and 100.");
});

test("pagination metadata computes totalPages, hasNext, and hasPrev", () => {
  assert.deepEqual(buildPaginationMeta({ page: 1, limit: 10, total: 0 }), {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  assert.deepEqual(buildPaginationMeta({ page: 1, limit: 10, total: 18 }), {
    page: 1,
    limit: 10,
    total: 18,
    totalPages: 2,
    hasNext: true,
    hasPrev: false,
  });
  assert.deepEqual(buildPaginationMeta({ page: 2, limit: 10, total: 18 }), {
    page: 2,
    limit: 10,
    total: 18,
    totalPages: 2,
    hasNext: false,
    hasPrev: true,
  });
});

test("report cache keys namespace by user and date, and degrade cleanly without REDIS_URL", async () => {
  assert.equal(reportCacheKey(7, "2026-10-15"), "reports:7:2026-10-15");
  const prev = process.env.REDIS_URL;
  delete process.env.REDIS_URL;
  try {
    assert.equal(await getCachedReport(7, "2026-10-15"), null);
  } finally {
    if (prev !== undefined) process.env.REDIS_URL = prev;
  }
});
