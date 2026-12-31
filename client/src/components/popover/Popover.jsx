import { useEffect, useRef } from "react";
import "./popover.css";

export default function Popover({
  open,
  onClose,
  trigger,
  title = "",
  className = "",
  children,
}) {
  const anchorRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event) {
      if (anchorRef.current && !anchorRef.current.contains(event.target)) {
        event.stopPropagation();
        onClose();
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("mousedown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, onClose]);

  return (
    <div ref={anchorRef} className={["popover-anchor", className].filter(Boolean).join(" ")}>
      {trigger}
      {open && (
        <div className="popover-panel" role="listbox">
          {title && <div className="popover-header">{title}</div>}
          {children}
        </div>
      )}
    </div>
  );
}
