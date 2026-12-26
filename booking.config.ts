import type { ThemeId } from "@/themes/themes";

/**
 * Everything personal about your booking page that is safe to be public.
 * Emails, phone numbers and keys go in .env.local instead (see .env.example).
 */
export const config = {
  /** Shown on the page and in invites. */
  name: "Sam Rivera",
  tagline: "Music lessons",
  /** The big words at the top, such as "Book time with Sam". Leave empty to use the meeting's title. */
  headline: "",

  /**
   * The look: lake, clay, bloom, slab, neon, wool, ridge, chrome, or one you add.
   * See them all, and how to add one, in docs/art.md.
   */
  theme: "clay" as ThemeId,

  meeting: {
    title: "30 minute chat",
    description: "Tell me what you're working on and we'll see if I can help.",
    durationMinutes: 30,
    /** Gap between start times. */
    slotStepMinutes: 30,
    /** Free time kept on each side of a booking. */
    bufferMinutes: 10,
    /** Nobody can book closer than this to now. */
    minNoticeMinutes: 4 * 60,
    /** How far ahead people can book. */
    windowDays: 30,
  },

  /** Your time zone, from https://en.wikipedia.org/wiki/List_of_tz_database_time_zones */
  timezone: "America/New_York",

  /** 0 = Sunday … 6 = Saturday. Use two rows for a day with a lunch break. */
  weeklyHours: [
    { day: 1, start: "09:00", end: "17:00" },
    { day: 2, start: "09:00", end: "17:00" },
    { day: 3, start: "09:00", end: "17:00" },
    { day: 4, start: "09:00", end: "17:00" },
    { day: 5, start: "09:00", end: "13:00" },
  ],

  /** Ways to meet, in the order shown: "video", "phone", "inPerson". */
  ways: ["video", "phone"] as ("video" | "phone" | "inPerson")[],
  /** Where to meet in person. Only shown to people who book that way. */
  inPersonAddress: "",

  limits: {
    /** Upcoming meetings one email address can hold at once. */
    upcomingPerGuest: 2,
    /** Bookings you will take in one day. */
    perDay: 6,
  },
};

export type Config = typeof config;
