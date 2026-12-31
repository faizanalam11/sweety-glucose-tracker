import { useState } from "react";
import Popover from "../popover";
import { CheckIcon, ChevronDownIcon } from "../../icons";
import "./select.css";

export default function Select({
  label,
  options = [],
  value,
  onChange,
  placeholder = "Choose an option",
  menuTitle = "",
  error = "",
  hint = "",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((item) => (item.id ?? item.value) === value);

  function handleSelect(optionValue) {
    onChange?.({ target: { value: optionValue } });
    setOpen(false);
  }

  const trigger = (
    <button
      type="button"
      className={["select-control", error ? "has-error" : "", open ? "is-open" : ""]
        .filter(Boolean)
        .join(" ")}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-invalid={error ? "true" : undefined}
      onClick={() => setOpen((prev) => !prev)}
    >
      <span className={selected ? "select-value" : "select-placeholder"}>
        {selected ? selected.label : placeholder}
      </span>
      <span className="select-chevron" aria-hidden="true">
        <ChevronDownIcon />
      </span>
    </button>
  );

  return (
    <div className={["select-field", className].filter(Boolean).join(" ")}>
      {label && <span className="select-label">{label}</span>}
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        trigger={trigger}
        title={menuTitle || label}
      >
        {options.map((item) => {
          const optionValue = item.id ?? item.value;
          const isSelected = optionValue === value;
          return (
            <button
              key={optionValue}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={["popover-item", isSelected ? "is-selected" : ""]
                .filter(Boolean)
                .join(" ")}
              onClick={() => handleSelect(optionValue)}
            >
              <span className="popover-item-main">{item.label}</span>
              {isSelected && (
                <span className="popover-check" aria-hidden="true">
                  <CheckIcon />
                </span>
              )}
            </button>
          );
        })}
      </Popover>
      {error ? (
        <span className="select-error">{error}</span>
      ) : hint ? (
        <span className="select-hint">{hint}</span>
      ) : null}
    </div>
  );
}
