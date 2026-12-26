import { expect, it } from "vitest";
import { themes } from "@/themes/themes";
import { config } from "../../booking.config";
import { isValidTimeZone } from "./format";

/** Catches slips in your own booking.config.ts, in plain words. */
it("booking.config.ts makes sense", () => {
  const { meeting: m, weeklyHours, ways } = config;
  expect(themes, "theme isn't one of the looks in src/themes/themes.ts").toHaveProperty(config.theme);
  expect(isValidTimeZone(config.timezone), `"${config.timezone}" isn't a time zone, like America/New_York`).toBe(true);
  expect(ways.length, "pick at least one way to meet").toBeGreaterThan(0);
  if (ways.includes("inPerson")) expect(config.inPersonAddress, "meeting in person needs inPersonAddress").not.toBe("");
  expect(m.durationMinutes > 0 && m.slotStepMinutes >= 5, "durationMinutes and slotStepMinutes need real numbers").toBe(true);
  expect(m.minNoticeMinutes, "minNoticeMinutes is longer than windowDays, so nothing is ever open").toBeLessThan(m.windowDays * 1440);
  expect(weeklyHours.length, "weeklyHours is empty, so nothing is ever open").toBeGreaterThan(0);
  for (const { day, start, end } of weeklyHours) {
    const minutes = (t: string) => (/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : NaN);
    expect(day >= 0 && day <= 6, `weeklyHours: day ${day} should be 0 (Sunday) to 6 (Saturday)`).toBe(true);
    expect(minutes(end) - minutes(start), `weeklyHours: ${start} to ${end} is shorter than one meeting. Times look like "09:00"`).toBeGreaterThanOrEqual(m.durationMinutes);
  }
});
