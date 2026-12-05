import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatNumber, formatTime, formatWeekday, parseDate, startOfWeek, weekdayNames, zoneName } from "../src/format/format.js";

const at = new Date("2025-04-21T18:04:59Z"); // 2025-04-22 03:04:59 in Seoul (Tue)

describe("dates and times", () => {
  it("formats dates as yyyy-mm-dd in the given zone", () => {
    expect(formatDate(at, { timeZone: "Asia/Seoul" })).toBe("2025-04-22");
    expect(formatDate(at, { timeZone: "America/Los_Angeles" })).toBe("2025-04-21");
  });
  it("formats 24-hour times, with optional seconds and zone name", () => {
    expect(formatTime(at, { timeZone: "Asia/Seoul" })).toBe("03:04");
    expect(formatTime(at, { timeZone: "Asia/Seoul", seconds: true })).toBe("03:04:59");
    expect(formatTime(new Date("2025-04-22T05:05:00Z"), { timeZone: "Asia/Seoul", showZone: true })).toBe("14:05 KST");
    expect(formatTime(new Date("2025-04-21T15:00:00Z"), { timeZone: "Asia/Seoul" })).toBe("00:00");
  });
  it("joins date and time with a space", () => {
    expect(formatDateTime(at, { timeZone: "Asia/Seoul" })).toBe("2025-04-22 03:04");
  });
  it("names zones", () => {
    expect(zoneName("Asia/Tokyo")).toBe("JST");
    expect(zoneName("UTC")).toBe("UTC");
    expect(zoneName("Asia/Kathmandu")).toBe("UTC+5:45");
    expect(zoneName("America/New_York", new Date("2025-01-15T12:00:00Z"))).toBe("EST");
  });
  it("gives short weekday names in each language, Monday first", () => {
    expect(formatWeekday(at, "en", { timeZone: "Asia/Seoul" })).toBe("Tue");
    expect(formatWeekday(at, "ko", { timeZone: "Asia/Seoul" })).toBe("화");
    expect(formatWeekday(at, "ja", { timeZone: "Asia/Seoul" })).toBe("火");
    expect(weekdayNames("en")[0]).toBe("Mon");
  });
  it("starts weeks on Monday", () => {
    expect(startOfWeek(at, { timeZone: "Asia/Seoul" })).toBe("2025-04-21");
    expect(startOfWeek(new Date("2025-04-27T03:00:00Z"), { timeZone: "Asia/Seoul" })).toBe("2025-04-21"); // Sunday
    expect(startOfWeek(new Date("2025-04-28T03:00:00Z"), { timeZone: "Asia/Seoul" })).toBe("2025-04-28"); // Monday
  });
  it("parses strict yyyy-mm-dd", () => {
    expect(parseDate("2025-02-28")).toEqual({ year: 2025, month: 2, day: 28 });
    expect(parseDate("2025-02-30")).toBeNull();
    expect(parseDate("2025-2-3")).toBeNull();
    expect(parseDate("22/04/2025")).toBeNull();
  });
  it("rejects invalid dates", () => {
    expect(() => formatDate("nope")).toThrow(RangeError);
  });
});

describe("numbers", () => {
  it("follow the UI language", () => {
    expect(formatNumber(1234567.89, "en")).toBe("1,234,567.89");
    expect(formatNumber(1234567.89, "ko")).toBe("1,234,567.89");
    expect(formatNumber(1234567.89, "ja")).toBe("1,234,567.89");
  });
});
