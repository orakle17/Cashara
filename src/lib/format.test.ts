import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDayMonth,
  formatMonth,
  formatMonthYear,
  formatNaira,
  formatPhone,
  formatTime,
  normalisePhone,
  plural,
} from "./format";

describe("formatNaira", () => {
  it("adds the naira sign and commas", () => {
    expect(formatNaira(1200000)).toBe("₦1,200,000");
    expect(formatNaira(42000)).toBe("₦42,000");
    expect(formatNaira(0)).toBe("₦0");
    expect(formatNaira(999)).toBe("₦999");
  });
  it("rounds to whole naira", () => {
    expect(formatNaira(97799.6)).toBe("₦97,800");
  });
  it("shows negatives with a minus sign", () => {
    expect(formatNaira(-15000)).toBe("−₦15,000");
  });
  it("refuses values that aren't numbers", () => {
    expect(() => formatNaira(Number.NaN)).toThrow(RangeError);
  });
});

describe("dates in West Africa Time", () => {
  it("formats a full date like 12 December 2026", () => {
    expect(formatDate("2026-12-12T09:00:00Z")).toBe("12 December 2026");
  });
  it("uses Lagos time, not UTC, near midnight", () => {
    // 23:30 UTC on 11 December is 00:30 on 12 December in Lagos (UTC+1).
    expect(formatDate("2026-12-11T23:30:00Z")).toBe("12 December 2026");
  });
  it("formats shorter forms", () => {
    expect(formatDayMonth("2026-12-01T10:00:00Z")).toBe("1 December");
    expect(formatMonthYear("2026-08-25T10:00:00Z")).toBe("August 2026");
    expect(formatMonth("2026-08-25T10:00:00Z")).toBe("August");
  });
  it("formats a time of day in WAT", () => {
    expect(formatTime("2026-12-12T14:05:00Z")).toBe("3:05 pm");
  });
  it("refuses an invalid date", () => {
    expect(() => formatDate("not a date")).toThrow(RangeError);
  });
});

describe("Nigerian phone numbers", () => {
  it.each([
    ["08031234567", "+2348031234567"],
    ["0803 123 4567", "+2348031234567"],
    ["+234 803 123 4567", "+2348031234567"],
    ["2348031234567", "+2348031234567"],
    ["8031234567", "+2348031234567"],
    ["0701-234-5678", "+2347012345678"],
    ["09151234567", "+2349151234567"],
  ])("normalises %s", (input, expected) => {
    expect(normalisePhone(input)).toBe(expected);
  });
  it.each(["0603123456", "12345", "+447700900123", "0803123456", "08231234567", ""])(
    "rejects %s",
    (input) => {
      expect(normalisePhone(input)).toBeNull();
    },
  );
  it("formats for display", () => {
    expect(formatPhone("+2348031234567")).toBe("+234 803 123 4567");
  });
});

describe("plural", () => {
  it("uses the right word", () => {
    expect(plural(1, "month")).toBe("1 month");
    expect(plural(8, "month")).toBe("8 months");
    expect(plural(2, "search", "searches")).toBe("2 searches");
  });
});

describe("maskPhone", () => {
  it("hides the middle of a phone number", async () => {
    const { maskPhone } = await import("./format");
    expect(maskPhone("+2348031234567")).toBe("+234 803 *** 4567");
    expect(maskPhone("08031234567")).toBe("+234 803 *** 4567");
    expect(maskPhone(null)).toBe("No phone");
    expect(maskPhone("12")).toBe("No phone");
  });
});

describe("naira amounts as people type them", () => {
  it("adds commas and drops anything that isn't a digit", async () => {
    const { withCommas } = await import("@/components/forms/NairaInput");
    expect(withCommas("180000")).toBe("180,000");
    expect(withCommas("1234567")).toBe("1,234,567");
    expect(withCommas("₦ 90,0000")).toBe("900,000");
    expect(withCommas("007")).toBe("7");
    expect(withCommas("")).toBe("");
  });
});
