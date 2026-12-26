import { config as yours } from "../../booking.config";

/** The tests use these answers instead of yours, so changing your hours or the ways you meet never breaks them. */
export const config: typeof yours = {
  ...yours,
  meeting: { ...yours.meeting, title: "30 minute chat", durationMinutes: 30, slotStepMinutes: 30, bufferMinutes: 10, minNoticeMinutes: 240, windowDays: 30 },
  timezone: "America/New_York",
  weeklyHours: [1, 2, 3, 4, 5].map((day) => ({ day, start: "09:00", end: day === 5 ? "13:00" : "17:00" })),
  ways: ["video", "phone"],
  limits: { upcomingPerGuest: 2, perDay: 6 },
};
