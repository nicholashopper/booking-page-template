import type { Interval } from "../availability";
import { type Booking, type CalendarClient, CalendarUnavailableError } from "./types";

/** A pretend calendar held in memory, with a few busy blocks so the page has something to avoid. */
interface Row {
  id: string;
  start: number;
  end: number;
  createdAt: number;
  booking?: Booking;
}

const DAY = 86_400_000;
const HOUR = 3_600_000;
const state = ((globalThis as { __mockCalendar?: { rows: Map<string, Row> } }).__mockCalendar ??= { rows: new Map() });
/** Tests read this. */
export const mockRows = state.rows;

function pretendMeetings(from: number, to: number): Interval[] {
  const out: Interval[] = [];
  for (let t = Math.floor(from / DAY) * DAY; t < to; t += DAY) {
    out.push({ start: t + 17 * HOUR, end: t + 18 * HOUR });
    if (Math.floor(t / DAY) % 3 === 0) out.push({ start: t + 14 * HOUR, end: t + 16 * HOUR });
  }
  return out;
}

function need(id: string): Row {
  const row = state.rows.get(id);
  if (!row) throw new CalendarUnavailableError("mock: no such event");
  return row;
}

export const mock: CalendarClient = {
  async busy(from, to) {
    if (process.env.MOCK_CALENDAR_DOWN) throw new CalendarUnavailableError("mock: calendar is down");
    return [...pretendMeetings(from, to), ...[...state.rows.values()].map(({ start, end }) => ({ start, end }))];
  },
  async hold(id, start, end) {
    state.rows.set(id, { id, start, end, createdAt: Date.now() });
  },
  async confirm(b, _invite, makeVideoLink) {
    const row = need(b.id);
    row.booking = { ...b, videoUrl: makeVideoLink ? "https://meet.google.com/abc-mock-xyz" : undefined };
    return row.booking;
  },
  async release(id) {
    state.rows.delete(id);
  },
  async get(id) {
    return state.rows.get(id)?.booking ?? null;
  },
  async move(id, start, end) {
    const row = need(id);
    Object.assign(row, { start, end });
    row.booking = { ...row.booking!, start, end };
    return row.booking;
  },
  async cancel(id) {
    state.rows.delete(id);
  },
  async appEvents(from, to) {
    return [...state.rows.values()]
      .filter((r) => r.start < to && r.end > from)
      .map((r) => ({ id: r.id, start: r.start, end: r.end, createdAt: r.createdAt, isHold: !r.booking, guestEmail: r.booking?.guestEmail }));
  },
};
