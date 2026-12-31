const DIGITS_RE = /^\d+$/;

export function parseStrictInt(raw, { min = 0, max = Number.MAX_SAFE_INTEGER, trim = false } = {}) {
  let numeric;
  if (typeof raw === "number") {
    numeric = raw;
  } else if (typeof raw === "string") {
    const candidate = trim ? raw.trim() : raw;
    if (!DIGITS_RE.test(candidate)) return null;
    numeric = Number(candidate);
  } else {
    return null;
  }

  if (!Number.isSafeInteger(numeric) || numeric < min || numeric > max) {
    return null;
  }

  return numeric;
}
