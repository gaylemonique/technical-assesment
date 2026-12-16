import { describe, expect, it } from "vitest";

import {
  addDays,
  addWeeks,
  formatDay,
  formatDuration,
  formatReportPeriod,
  latestWorkday,
  reportPeriod,
  stepWorkday,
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

describe("day helpers", () => {
  it("adds days across month ends", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-01", -1)).toBe("2026-11-30");
  });

  it("steps over weekends", () => {
    expect(stepWorkday("2026-12-18", 1)).toBe("2026-12-21"); // Fri → Mon
    expect(stepWorkday("2026-12-21", -1)).toBe("2026-12-18"); // Mon → Fri
    expect(stepWorkday("2026-12-15", 1)).toBe("2026-12-16");
  });

  it("uses Friday as the latest workday on a weekend", () => {
    expect(latestWorkday(new Date(2026, 11, 16))).toBe("2026-12-16"); // Wed
    expect(latestWorkday(new Date(2026, 11, 19))).toBe("2026-12-18"); // Sat
    expect(latestWorkday(new Date(2026, 11, 20))).toBe("2026-12-18"); // Sun
  });

  it("stores a weekly on its Monday and a daily on its day", () => {
    expect(reportPeriod("weekly", "2026-12-16")).toEqual({
      weekStart: "2026-12-14",
      reportDate: "2026-12-14",
    });
    expect(reportPeriod("daily", "2026-12-16")).toEqual({
      weekStart: "2026-12-14",
      reportDate: "2026-12-16",
    });
  });

  it("formats a day and a report's span", () => {
    expect(formatDay("2026-12-15")).toBe("Tue, Dec 15, 2026");
    expect(
      formatReportPeriod({ kind: "daily", weekStart: "2026-12-14", reportDate: "2026-12-15" }),
    ).toBe("Tue, Dec 15, 2026");
    expect(
      formatReportPeriod({ kind: "weekly", weekStart: "2026-12-14", reportDate: "2026-12-14" }),
    ).toBe("Dec 14 – 18, 2026");
  });
});
