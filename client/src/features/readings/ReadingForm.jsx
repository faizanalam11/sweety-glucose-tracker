import { useEffect, useRef, useState } from "react";
import { api } from "../../api.js";
import Button from "../../components/button";
import Select from "../../components/select";
import { SLOTS, slotLabel } from "../../constants/slots.js";
import { clientValidate } from "../../utils/validation.js";

function firstFreeSlot(usedSlots) {
  return SLOTS.find((item) => !usedSlots.has(item.id))?.id || "morning_fasting";
}

export default function ReadingForm({
  sessionId,
  date,
  usedSlots,
  editing,
  onSaved,
  onError,
  onBusyChange,
}) {
  const targetDate = editing?.date ?? date;
  const userPickedSlotRef = useRef(false);
  const [slot, setSlot] = useState(editing?.slot || firstFreeSlot(usedSlots));
  const [value, setValue] = useState(editing?.value != null ? String(editing.value) : "");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    userPickedSlotRef.current = false;
    setSlot(editing?.slot || firstFreeSlot(usedSlots));
    setValue(editing?.value != null ? String(editing.value) : "");
    setFormError("");
    // Intentionally exclude usedSlots so async refreshes don't wipe user input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, date, sessionId]);

  useEffect(() => {
    if (!editing && !userPickedSlotRef.current && usedSlots.has(slot)) {
      setSlot(firstFreeSlot(usedSlots));
    }
  }, [editing, usedSlots, slot]);

  async function handleSubmit(event) {
    event.preventDefault();
    onError("");
    const message = clientValidate({ date: targetDate, slot, value });
    if (message) {
      setFormError(message);
      return;
    }
    if (!editing && usedSlots.size >= 4) {
      setFormError("You can add only 4 readings per day.");
      return;
    }
    if (!editing && usedSlots.has(slot)) {
      const label = slotLabel(slot);
      const article = /^[aeiou]/i.test(label) ? "an" : "a";
      setFormError(`You already have ${article} ${label} reading for this date.`);
      return;
    }

    setBusy(true);
    onBusyChange?.(true);
    setFormError("");
    try {
      const payload = { date: targetDate, slot, value: Number(value.trim()) };
      if (editing) {
        await api(`/api/readings/${editing.id}`, { method: "PUT", body: payload });
      } else {
        await api("/api/readings", { method: "POST", body: payload });
      }
      setBusy(false);
      onBusyChange?.(false);
      setValue("");
      await onSaved(sessionId);
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <Select
        label="Time slot"
        value={slot}
        options={SLOTS}
        onChange={(e) => {
          userPickedSlotRef.current = true;
          setSlot(e.target.value);
          if (formError) setFormError("");
        }}
      />
      <label>
        Glucose value (mg/dl)
        <input
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (formError) setFormError("");
          }}
          placeholder="e.g. 112"
        />
      </label>
      {formError && <p className="error" role="alert">{formError}</p>}
      <div className="row-actions">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : editing ? "Save changes" : "Add reading"}
        </Button>
      </div>
    </form>
  );
}
