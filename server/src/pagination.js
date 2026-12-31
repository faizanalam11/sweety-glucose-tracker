import { parseStrictInt } from "./numbers.js";

const MAX_OFFSET = 1_000_000;

export function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const rawPage = query.page;
  const rawLimit = query.limit;

  const page = rawPage === undefined || rawPage === "" ? 1 : parseStrictInt(rawPage, { min: 1 });
  if (page === null) {
    return { error: "Page must be a positive whole number." };
  }

  const limit =
    rawLimit === undefined || rawLimit === ""
      ? defaultLimit
      : parseStrictInt(rawLimit, { min: 1, max: maxLimit });
  if (limit === null) {
    return { error: `Limit must be a whole number between 1 and ${maxLimit}.` };
  }

  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset) || offset > MAX_OFFSET) {
    return { error: "Page is too large." };
  }

  return { page, limit, offset };
}

export function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}
