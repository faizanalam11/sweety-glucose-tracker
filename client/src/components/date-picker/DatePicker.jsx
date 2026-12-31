import { useEffect, useState } from "react";
import Popover from "../popover";
import { CalendarIcon, ChevronDownIcon } from "../../icons";
import { formatDisplayDate, parseIso, todayIso } from "../../dates.js";
import "./date-picker.css";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function buildCalendarDays(viewYear, viewMonth) {
  const firstDay = new Date(viewYear, viewMonth, 1);
  const startOffset = firstDay.getDay();
  const startDate = new Date(viewYear, viewMonth, 1 - startOffset);
  const days = [];

  for (let i = 0; i < 42; i += 1) {
    const current = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    days.push({
      iso: todayIso(current),
      day: current.getDate(),
      outside: current.getMonth() !== viewMonth,
    });
  }
  return days;
}

export default function DatePicker({
  label = "",
  value,
  max = todayIso(),
  onChange,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseIso(value) || parseIso(todayIso());
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  useEffect(() => {
    if (open) {
      const target = parseIso(value) || parseIso(todayIso());
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
    }
  }, [open, value]);

  const today = todayIso();
  const days = buildCalendarDays(viewYear, viewMonth);
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });

  const nextMonthIso = todayIso(new Date(viewYear, viewMonth + 1, 1));
  const canGoNext = !max || nextMonthIso <= max;

  function shiftMonth(delta) {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(shifted.getFullYear());
    setViewMonth(shifted.getMonth());
  }

  function handlePick(iso) {
    onChange?.(iso);
    setOpen(false);
  }

  const trigger = (
    <button
      type="button"
      className={["date-picker-control", open ? "is-open" : ""].filter(Boolean).join(" ")}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => setOpen((prev) => !prev)}
    >
      <span className="date-picker-icon" aria-hidden="true">
        <CalendarIcon />
      </span>
      <span className="date-picker-value">
        {formatDisplayDate(value || today, { weekday: "short" })}
      </span>
      <span className="date-picker-chevron" aria-hidden="true">
        <ChevronDownIcon />
      </span>
    </button>
  );

  return (
    <div className={["date-picker-field", className].filter(Boolean).join(" ")}>
      {label && <span className="date-picker-label">{label}</span>}
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        trigger={trigger}
        className="date-picker-popover"
      >
        <div className="calendar-header">
          <button
            type="button"
            className="calendar-nav"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            ‹
          </button>
          <span className="calendar-month">{monthLabel}</span>
          <button
            type="button"
            className="calendar-nav"
            aria-label="Next month"
            disabled={!canGoNext}
            onClick={() => shiftMonth(1)}
          >
            ›
          </button>
        </div>
        <div className="calendar-grid">
          {WEEKDAYS.map((day) => (
            <span key={day} className="calendar-weekday">
              {day}
            </span>
          ))}
          {days.map((item) => {
            const disabled = Boolean(max && item.iso > max);
            const isSelected = item.iso === value;
            const isToday = item.iso === today;
            return (
              <button
                key={item.iso}
                type="button"
                disabled={disabled}
                className={[
                  "calendar-day",
                  item.outside ? "is-outside" : "",
                  isToday ? "is-today" : "",
                  isSelected ? "is-selected" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => handlePick(item.iso)}
              >
                {item.day}
              </button>
            );
          })}
        </div>
        <div className="calendar-footer">
          <button
            type="button"
            className="calendar-today"
            disabled={Boolean(max && today > max)}
            onClick={() => {
              if (!max || today <= max) handlePick(today);
            }}
          >
            Today
          </button>
        </div>
      </Popover>
    </div>
  );
}
