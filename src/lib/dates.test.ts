import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateRange,
  formatMonthYear,
  formatYearRange,
  getDuration,
  parseDate,
} from "./dates";

describe("parseDate", () => {
  it("parses YYYY-MM to the first of the month in UTC", () => {
    expect(parseDate("2025-10").toISOString()).toBe("2025-10-01T00:00:00.000Z");
  });

  it("parses YYYY to January in UTC", () => {
    expect(parseDate("2012").toISOString()).toBe("2012-01-01T00:00:00.000Z");
  });

  it.each([
    "",
    "25",
    "2025-1",
    "2025-00",
    "2025-13",
    "2025-10-05",
    "2025/10",
    "October 2025",
    "2025-10 ",
    "abcd",
  ])("rejects %j", (input) => {
    expect(() => parseDate(input)).toThrow(/Invalid date/);
  });
});

describe("formatDate", () => {
  it("formats an ISO date to en-GB long format", () => {
    expect(formatDate("2024-06-15")).toBe("15 June 2024");
  });

  it("formats a different date correctly", () => {
    expect(formatDate("2023-01-01")).toBe("1 January 2023");
  });

  it("prints the same day in any timezone, including west of UTC", () => {
    // `new Date("2024-06-15")` is midnight UTC, which is 14 June in New York.
    expect(formatDate("2024-06-15")).toBe("15 June 2024");
    expect(formatDate("2024-01-01")).toBe("1 January 2024");
    expect(formatDate("2024-12-31")).toBe("31 December 2024");
  });

  it("formats an ISO 8601 timestamp using its UTC day", () => {
    expect(formatDate("2024-03-15T10:00:00.000Z")).toBe("15 March 2024");
    expect(formatDate("2024-03-15T23:59:59.999Z")).toBe("15 March 2024");
  });

  it.each(["", "not a date", "15 June 2024", "2024-13-01", "2024-6-15"])(
    "throws on %j instead of printing Invalid Date",
    (input) => {
      expect(() => formatDate(input)).toThrow(/Invalid date/);
    },
  );
});

describe("formatMonthYear", () => {
  it("formats YYYY-MM as short month and year", () => {
    expect(formatMonthYear("2025-10")).toBe("Oct 2025");
    expect(formatMonthYear("2020-03")).toBe("Mar 2020");
  });

  it("keeps the first and last months in the right year, in any timezone", () => {
    expect(formatMonthYear("2020-01")).toBe("Jan 2020");
    expect(formatMonthYear("2020-12")).toBe("Dec 2020");
  });

  it("returns a bare year as it is", () => {
    expect(formatMonthYear("2012")).toBe("2012");
  });

  it("rejects malformed input", () => {
    expect(() => formatMonthYear("2025-13")).toThrow(/Invalid date/);
    expect(() => formatMonthYear("soon")).toThrow(/Invalid date/);
  });
});

describe("formatDateRange", () => {
  it("joins start and end with an em dash", () => {
    expect(formatDateRange("2021-11", "2025-10")).toBe("Nov 2021 — Oct 2025");
  });

  it("shows Present when there's no end date", () => {
    expect(formatDateRange("2025-10")).toBe("Oct 2025 — Present");
  });

  it("handles year-only dates", () => {
    expect(formatDateRange("2012", "2015")).toBe("2012 — 2015");
  });
});

describe("getDuration", () => {
  // `now` is built with Date.UTC so these results don't depend on the test timezone.
  const at = (y: number, m: number, d = 15) => new Date(Date.UTC(y, m - 1, d));

  it("measures a finished role between its start and end months", () => {
    expect(getDuration("2021-11", "2025-10")).toBe("3 yr 11 mo");
  });

  it("measures a current role up to the supplied date", () => {
    expect(getDuration("2025-10", undefined, at(2026, 4))).toBe("6 mo");
    expect(getDuration("2025-10", undefined, at(2026, 11, 1))).toBe("1 yr 1 mo");
  });

  it("never reports less than one month", () => {
    expect(getDuration("2025-10", "2025-10")).toBe("1 mo");
    expect(getDuration("2025-10", undefined, at(2025, 10))).toBe("1 mo");
  });

  it("reports under a year as months only", () => {
    expect(getDuration("2016-01", "2016-05")).toBe("4 mo");
    expect(getDuration("2016-01", "2016-12")).toBe("11 mo");
  });

  it("reports an exact number of years without a months part", () => {
    expect(getDuration("2020-03", "2021-03")).toBe("1 yr");
    expect(getDuration("2020-03", "2023-03")).toBe("3 yr");
    expect(getDuration("2020-03", undefined, at(2022, 3))).toBe("2 yr");
  });

  it("reports years and months together", () => {
    expect(getDuration("2020-03", "2021-04")).toBe("1 yr 1 mo");
    expect(getDuration("2017-10", "2019-01")).toBe("1 yr 3 mo");
  });

  it("clamps an end before the start to one month", () => {
    expect(getDuration("2025-10", "2025-01")).toBe("1 mo");
  });

  it("handles year-only dates", () => {
    expect(getDuration("2012", "2015")).toBe("3 yr");
  });

  it("rejects malformed input", () => {
    expect(() => getDuration("2025-13", "2026-01")).toThrow(/Invalid date/);
  });
});

describe("formatYearRange", () => {
  it("shows Present for current roles", () => {
    expect(formatYearRange("2025-10")).toBe("2025 – Present");
  });

  it("collapses a range within one year", () => {
    expect(formatYearRange("2016-01", "2016-05")).toBe("2016");
  });

  it("handles year-only dates", () => {
    expect(formatYearRange("2012", "2015")).toBe("2012 – 2015");
  });

  it("rejects malformed input", () => {
    expect(() => formatYearRange("20x5")).toThrow(/Invalid date/);
  });
});
