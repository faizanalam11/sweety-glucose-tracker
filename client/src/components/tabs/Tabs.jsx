import { useEffect, useRef, useState } from "react";
import "./tabs.css";

export default function Tabs({
  items = [],
  value,
  onChange,
  ariaLabel = "Tabs",
  className = "",
}) {
  const tabRefs = useRef({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const activeEl = tabRefs.current[value];
    if (activeEl) {
      setIndicator({ left: activeEl.offsetLeft, width: activeEl.offsetWidth });
    }
  }, [value, items]);

  return (
    <div
      className={["view-tabs", className].filter(Boolean).join(" ")}
      role="tablist"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => { tabRefs.current[item.value] = el; }}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={isActive ? "view-tab active" : "view-tab"}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        );
      })}
      <span
        className="view-tab-indicator"
        style={{ transform: `translateX(${indicator.left}px)`, width: `${indicator.width}px` }}
        aria-hidden="true"
      />
    </div>
  );
}
