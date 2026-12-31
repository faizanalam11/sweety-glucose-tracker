import "./listing.css";

export default function Listing({
  items = [],
  compact = false,
  renderActions,
  className = "",
}) {
  return (
    <ul className={["listing", compact ? "is-compact" : "", className].filter(Boolean).join(" ")}>
      {items.map((item) => (
        <li key={item.id} className="listing-item">
          <div className="listing-main">
            <strong className="listing-title">{item.title}</strong>
            <span className="listing-value">{item.value}</span>
          </div>
          {renderActions && <div className="listing-actions">{renderActions(item)}</div>}
        </li>
      ))}
    </ul>
  );
}
