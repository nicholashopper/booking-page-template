import type { Interval } from "../availability";

export type Way = "video" | "phone" | "inPerson";

export interface Booking {
  id: string;
  start: number; // epoch ms
  end: number;
  guestName: string;
  guestEmail: string;
  guestTimezone: string;
  notes: string;
  way: Way;
  videoUrl?: string;
}

/** What people see on the calendar event. */
export interface InviteText {
  summary: string;
  description: string;
  location?: string;
}

/** A row on the calendar that belongs to this app: a real booking, or a short-lived hold on a time. */
export interface AppEvent {
  id: string;
  start: number;
  end: number;
  createdAt: number;
  isHold: boolean;
  guestEmail?: string;
}

/** The calendar could not be read or written. The page shows an error, never open times. */
export class CalendarUnavailableError extends Error {}

/**
 * Everything the app needs from a calendar service. To support a new one, write these seven functions
 * and add it to index.ts. docs/calendars.md has notes for Outlook, iCloud and others.
 */
export interface CalendarClient {
  /** Busy time across every calendar that should block bookings. Must throw if any one can't be read. */
  busy(from: number, to: number): Promise<Interval[]>;
  /** Put a private placeholder on the calendar. No guests, no emails. */
  hold(id: string, start: number, end: number): Promise<void>;
  /** Turn a hold into the real meeting: add the guest and video link, and send the invite. */
  confirm(b: Omit<Booking, "videoUrl">, invite: InviteText, makeVideoLink: boolean): Promise<Booking>;
  /** Remove a hold without telling anyone. */
  release(id: string): Promise<void>;
  get(id: string): Promise<Booking | null>;
  /** Change the time and tell the guest. */
  move(id: string, start: number, end: number): Promise<Booking>;
  /** Delete the meeting and tell the guest. */
  cancel(id: string): Promise<void>;
  /**
   * This app's own events overlapping [from, to), including holds. Follow every page of results. If holds
   * and bookings need separate requests, read holds first, so one that is confirmed in between isn't missed.
   */
  appEvents(from: number, to: number): Promise<AppEvent[]>;
}
