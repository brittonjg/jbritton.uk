// Pure date helpers. Kept free of data and `fs` imports so client components
// can use them without bundling experience.json or Node modules.
//
// Everything is calendar-based and runs in UTC, so a build or a browser in any
// timezone prints the same day and month.

const PARTIAL_DATE = /^(\d{4})(?:-(\d{2}))?$/;
const FULL_DATE = /^\d{4}-\d{2}-\d{2}(?:T[\w:.+-]+Z?)?$/;

/**
 * Parses `YYYY` or `YYYY-MM` to the first of that month, in UTC.
 * Throws on anything else, including month 00 or 13.
 */
export function parseDate(dateStr: string): Date {
  const match = PARTIAL_DATE.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid date "${dateStr}": expected YYYY or YYYY-MM`);
  }
  const year = Number(match[1]);
  const month = match[2] === undefined ? 1 : Number(match[2]);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid date "${dateStr}": month must be 01 to 12`);
  }
  return new Date(Date.UTC(year, month - 1, 1));
}

/** Formats `YYYY-MM-DD` or an ISO 8601 timestamp as "15 June 2024". */
export function formatDate(dateString: string): string {
  const date = FULL_DATE.test(dateString) ? new Date(dateString) : null;
  if (!date || Number.isNaN(date.getTime())) {
    throw new Error(
      `Invalid date "${dateString}": expected YYYY-MM-DD or an ISO 8601 timestamp`,
    );
  }
  return date.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateRange(startDate: string, endDate?: string): string {
  const start = formatMonthYear(startDate);
  const end = endDate ? formatMonthYear(endDate) : "Present";
  return `${start} — ${end}`;
}

export function formatYearRange(startDate: string, endDate?: string): string {
  const start = String(parseDate(startDate).getUTCFullYear());
  const end = endDate ? String(parseDate(endDate).getUTCFullYear()) : "Present";
  return start === end ? start : `${start} – ${end}`;
}

export function formatMonthYear(dateStr: string): string {
  const date = parseDate(dateStr);
  if (dateStr.length === 4) return dateStr;

  return date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Whole months between start and end (or `now` when the role is current),
 * formatted as "1 yr 3 mo".
 */
export function getDuration(
  startDate: string,
  endDate?: string,
  now: Date = new Date(),
): string {
  const start = parseDate(startDate);
  const end = endDate ? parseDate(endDate) : now;

  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - start.getUTCMonth());

  if (months < 1) months = 1;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 0) return `${remainingMonths} mo`;
  if (remainingMonths === 0) return `${years} yr`;
  return `${years} yr ${remainingMonths} mo`;
}
