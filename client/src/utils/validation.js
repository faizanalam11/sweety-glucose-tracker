import { SLOTS } from "../constants/slots.js";
import { isIsoDate, todayIso } from "../dates.js";

export function clientValidate({ date, slot, value }) {
  if (!isIsoDate(date)) return "Please enter a valid date.";
  if (date > todayIso()) return "Date cannot be in the future.";
  if (!SLOTS.some((item) => item.id === slot)) return "Please choose a valid time slot.";

  if (value === "" || value === null || value === undefined) {
    return "Please enter a glucose value.";
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "Please enter a glucose value.";
    if (!/^\d+$/.test(trimmed)) return "Value must be between 40 and 600 mg/dl.";
    const numeric = Number(trimmed);
    if (!Number.isSafeInteger(numeric) || numeric < 40 || numeric > 600) {
      return "Value must be between 40 and 600 mg/dl.";
    }
    return "";
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 40 || value > 600) {
    return "Value must be between 40 and 600 mg/dl.";
  }
  return "";
}
