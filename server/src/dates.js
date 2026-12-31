const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function todayIso(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function startOfMonth(isoDate) {
  return `${isoDate.slice(0, 7)}-01`;
}

export function previousMonthRange(isoDate) {
  const [year, month] = isoDate.split("-").map(Number);
  const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
  const prevYear = String(prevMonthDate.getUTCFullYear()).padStart(4, "0");
  const prevMonth = prevMonthDate.getUTCMonth() + 1;
  const lastDay = new Date(Date.UTC(prevMonthDate.getUTCFullYear(), prevMonth, 0)).getUTCDate();
  const mm = String(prevMonth).padStart(2, "0");
  return {
    start: `${prevYear}-${mm}-01`,
    end: `${prevYear}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function formatDisplayDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
