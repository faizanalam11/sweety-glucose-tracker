import { isIsoDate, todayIso } from "./dates.js";
import { parseStrictInt } from "./numbers.js";
import { SLOT_IDS, slotLabel } from "./slots.js";

export const ERRORS = {
  valueRequired: "Please enter a glucose value.",
  valueRange: "Value must be between 40 and 600 mg/dl.",
  duplicateSlot: (slotId) => {
    const label = slotLabel(slotId);
    const article = /^[aeiou]/i.test(label) ? "an" : "a";
    return `You already have ${article} ${label} reading for this date.`;
  },
  maxPerDay: "You can add only 4 readings per day.",
  futureDate: "Date cannot be in the future.",
  invalidDate: "Please enter a valid date.",
  invalidSlot: "Please choose a valid time slot.",
};

export function parseGlucoseValue(value) {
  if (value === undefined || value === null) {
    return { error: ERRORS.valueRequired };
  }
  if (typeof value === "string" && !value.trim()) {
    return { error: ERRORS.valueRequired };
  }
  const numeric = parseStrictInt(value, { min: 40, max: 600, trim: true });
  if (numeric === null) {
    return { error: ERRORS.valueRange };
  }
  return { value: numeric };
}

export function validateReadingInput({ date, slot, value }, { now = new Date() } = {}) {
  if (!isIsoDate(date)) {
    return { error: ERRORS.invalidDate };
  }
  if (date > todayIso(now)) {
    return { error: ERRORS.futureDate };
  }
  if (!SLOT_IDS.includes(slot)) {
    return { error: ERRORS.invalidSlot };
  }

  const parsed = parseGlucoseValue(value);
  if (parsed.error) return parsed;

  return { date, slot, value: parsed.value };
}

export function checkDayConstraints({ existingForDate, slot, editingId = null }) {
  const others = existingForDate.filter((row) => row.id !== editingId);
  if (others.some((row) => row.slot === slot)) {
    return { error: ERRORS.duplicateSlot(slot) };
  }
  if (editingId == null && others.length >= 4) {
    return { error: ERRORS.maxPerDay };
  }
  return {};
}
