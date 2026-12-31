import { describe, expect, it } from "vitest";
import { clientValidate } from "./validation.js";
import { todayIso } from "../dates.js";

describe("clientValidate", () => {
  const today = todayIso();

  it("accepts boundary whole numbers 40 and 600", () => {
    expect(clientValidate({ date: today, slot: "morning_fasting", value: "40" })).toBe("");
    expect(clientValidate({ date: today, slot: "after_dinner", value: "600" })).toBe("");
  });

  it("rejects empty values", () => {
    expect(clientValidate({ date: today, slot: "morning_fasting", value: "" })).toBe(
      "Please enter a glucose value."
    );
  });

  it("rejects out-of-range and decimal values", () => {
    expect(clientValidate({ date: today, slot: "morning_fasting", value: "39" })).toBe(
      "Value must be between 40 and 600 mg/dl."
    );
    expect(clientValidate({ date: today, slot: "morning_fasting", value: "601" })).toBe(
      "Value must be between 40 and 600 mg/dl."
    );
    expect(clientValidate({ date: today, slot: "morning_fasting", value: "110.5" })).toBe(
      "Value must be between 40 and 600 mg/dl."
    );
  });

  it("rejects missing date, future date, and invalid slot", () => {
    expect(clientValidate({ date: "", slot: "morning_fasting", value: "110" })).toBe(
      "Please enter a valid date."
    );
    expect(clientValidate({ date: "2099-01-01", slot: "morning_fasting", value: "110" })).toBe(
      "Date cannot be in the future."
    );
    expect(clientValidate({ date: today, slot: "midnight_snack", value: "110" })).toBe(
      "Please choose a valid time slot."
    );
  });
});
