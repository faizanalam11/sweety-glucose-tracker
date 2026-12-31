export const SLOTS = [
  { id: "morning_fasting", label: "Morning (fasting)" },
  { id: "after_breakfast", label: "After breakfast" },
  { id: "after_lunch", label: "After lunch" },
  { id: "after_dinner", label: "After dinner" },
];

export function slotLabel(slotId) {
  return SLOTS.find((slot) => slot.id === slotId)?.label ?? slotId;
}
