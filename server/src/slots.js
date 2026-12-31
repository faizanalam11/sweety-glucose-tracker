export const SLOTS = [
  { id: "morning_fasting", label: "Morning (fasting)" },
  { id: "after_breakfast", label: "After breakfast" },
  { id: "after_lunch", label: "After lunch" },
  { id: "after_dinner", label: "After dinner" },
];

export const SLOT_IDS = SLOTS.map((slot) => slot.id);

export const SLOT_ORDER_SQL = `CASE slot ${SLOTS.map(
  (slot, index) => `WHEN '${slot.id}' THEN ${index + 1}`
).join(" ")} ELSE ${SLOTS.length + 1} END`;

export function slotOrder(slotId) {
  const index = SLOT_IDS.indexOf(slotId);
  return index === -1 ? SLOTS.length + 1 : index + 1;
}

export function slotLabel(slotId) {
  return SLOTS.find((slot) => slot.id === slotId)?.label ?? slotId;
}
