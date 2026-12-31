import "./buttons.css";

export default function Button({
  variant = "primary",
  size = "28",
  type = "button",
  className = "",
  children,
  ...props
}) {
  const classes = ["btn", `btn-${variant}`, size === "24" ? "btn-24" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
