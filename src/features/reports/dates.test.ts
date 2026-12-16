import { describe, expect, it } from "vitest";

import {
  addWeeks,
  formatDuration,
  formatWeekRange,
  mondayOf,
  parseIsoDate,
  toIsoDate,
} from "./dates";

describe("addWeeks", () => {
  it("moves whole weeks across month and year boundaries", () => {
    expect(addWeeks("2026-12-28", 1)).toBe("2027-01-04");
    expect(addWeeks("2027-01-04", -1)).toBe("2026-12-28");
  });

  it("stays on the same weekday across a daylight-saving change", () => {
    expect(addWeeks("2026-03-02", 1)).toBe("2026-03-09");
    expect(addWeeks("2026-10-26", 1)).toBe("2026-11-02");
  });
});

describe("mondayOf", () => {
  it("returns the same day for a Monday", () => {
    expect(mondayOf(new Date(2026, 11, 14))).toBe("2026-12-14");
  });

  it("goes back to Monday from mid-week and Sunday", () => {
    expect(mondayOf(new Date(2026, 11, 18))).toBe("2026-12-14");
    expect(mondayOf(new Date(2026, 11, 20))).toBe("2026-12-14");
  });

  it("crosses month and year boundaries", () => {
    expect(mondayOf(new Date(2027, 0, 1))).toBe("2026-12-28");
  });
});

describe("parseIsoDate / toIsoDate", () => {
  it("round-trips without time zone drift", () => {
    expect(toIsoDate(parseIsoDate("2026-03-09"))).toBe("2026-03-09");
  });
});

describe("formatWeekRange", () => {
  it("formats a week inside one month", () => {
    expect(formatWeekRange("2026-12-14")).toBe("Dec 14 – 18, 2026");
  });

  it("formats a week spanning two months", () => {
    expect(formatWeekRange("2026-11-30")).toBe("Nov 30 – Dec 4, 2026");
  });

  it("formats a week spanning two years", () => {
    expect(formatWeekRange("2026-12-28")).toBe("Dec 28, 2026 – Jan 1, 2027");
  });
});

describe("formatDuration", () => {
  it("shows seconds under a minute", () => {
    expect(formatDuration(14_200)).toBe("14s");
    expect(formatDuration(200)).toBe("1s");
  });

  it("shows minutes and seconds", () => {
    expect(formatDuration(65_000)).toBe("1m 5s");
    expect(formatDuration(120_000)).toBe("2m");
  });
});
