import { describe, expect, it } from "vitest";
import { type Host, isOfferedSlot, openSlots } from "./availability";

const HOUR = 3_600_000;
const host = (over: Partial<Host> = {}): Host => ({
  timezone: "America/New_York",
  weeklyHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: "09:00", end: "11:00" })),
  meeting: { title: "", description: "", durationMinutes: 30, slotStepMinutes: 30, bufferMinutes: 0, minNoticeMinutes: 0, windowDays: 30 },
  ...over,
});
const iso = (xs: number[]) => xs.map((x) => new Date(x).toISOString().slice(0, 16));

describe("open times", () => {
  it("keeps the same clock time when the clocks change", () => {
    // US clocks go forward on 14 March 2027: 9:00 moves from 14:00 UTC to 13:00 UTC.
    const from = Date.parse("2027-03-13T00:00Z");
    const starts = iso(openSlots(host(), [], from, from + 48 * HOUR, from));
    expect(starts[0]).toBe("2027-03-13T14:00");
    expect(starts).toContain("2027-03-14T13:00");
  });

  it("keeps the buffer free on both sides of a meeting", () => {
    const from = Date.parse("2027-01-11T00:00Z");
    const h = host({ meeting: { ...host().meeting, bufferMinutes: 15 } });
    const busy = [{ start: Date.parse("2027-01-11T15:00Z"), end: Date.parse("2027-01-11T15:30Z") }];
    expect(iso(openSlots(h, busy, from, from + 24 * HOUR, from))).toEqual(["2027-01-11T14:00"]);
  });

  it("respects notice and the booking window", () => {
    const now = Date.parse("2027-01-11T14:10Z");
    const h = host({ meeting: { ...host().meeting, minNoticeMinutes: 60, windowDays: 1 } });
    expect(iso(openSlots(h, [], now, now + 72 * HOUR, now))[0]).toBe("2027-01-11T15:30");
    expect(isOfferedSlot(h, Date.parse("2027-01-13T14:00Z"), now)).toBe(false);
  });
});
