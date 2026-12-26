import { TZDate } from "@date-fns/tz";
import type { Config } from "@/booking.config";

/** The parts of the config that decide when you can be booked. */
export type Host = Pick<Config, "meeting" | "timezone" | "weeklyHours">;

export interface Interval {
  start: number; // epoch ms
  end: number;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function parseHm(hm: string): [number, number] {
  const [h, m] = hm.split(":").map(Number);
  return [h, m];
}

/** The booking horizon for a host: [earliest bookable start, latest bookable start). */
export function bookingHorizon(host: Host, now: number): Interval {
  return {
    start: now + host.meeting.minNoticeMinutes * MINUTE,
    end: now + host.meeting.windowDays * DAY,
  };
}

/**
 * Every candidate slot start in [from, to) from the host's weekly hours, before busy time is applied.
 * Days are walked in the host's timezone so DST shifts move the wall clock, not the hours.
 */
export function candidateSlots(host: Host, from: number, to: number): number[] {
  const { durationMinutes, slotStepMinutes } = host.meeting;
  const tz = host.timezone;
  const slots: number[] = [];

  // Start one day early so a range beginning late in a host day still sees that day.
  const first = new TZDate(from - DAY, tz);
  let y = first.getFullYear();
  let mo = first.getMonth();
  let d = first.getDate();

  for (;;) {
    const midnight = new TZDate(y, mo, d, 0, 0, tz);
    if (midnight.getTime() >= to) break;
    const weekday = midnight.getDay();

    for (const w of host.weeklyHours) {
      if (w.day !== weekday) continue;
      const [sh, sm] = parseHm(w.start);
      const [eh, em] = parseHm(w.end);
      const windowStart = new TZDate(y, mo, d, sh, sm, tz).getTime();
      const windowEnd = new TZDate(y, mo, d, eh, em, tz).getTime();
      for (
        let t = windowStart;
        t + durationMinutes * MINUTE <= windowEnd;
        t += slotStepMinutes * MINUTE
      ) {
        if (t >= from && t < to) slots.push(t);
      }
    }

    const next = new TZDate(y, mo, d + 1, 12, 0, tz);
    y = next.getFullYear();
    mo = next.getMonth();
    d = next.getDate();
  }

  return slots.sort((a, b) => a - b);
}

/**
 * Slot starts in [from, to) inside the horizon, split by whether they clear busy time plus buffers.
 * Blocked slots are shown greyed out, so guests see the host's day rather than gaps.
 */
export function slotSchedule(
  host: Host,
  busy: Interval[],
  from: number,
  to: number,
  now: number,
): { open: number[]; blocked: number[] } {
  const horizon = bookingHorizon(host, now);
  const lo = Math.max(from, horizon.start);
  const hi = Math.min(to, horizon.end);
  const open: number[] = [];
  const blocked: number[] = [];
  if (lo >= hi) return { open, blocked };

  const duration = host.meeting.durationMinutes * MINUTE;
  const buffer = host.meeting.bufferMinutes * MINUTE;

  for (const start of candidateSlots(host, lo, hi)) {
    const blockStart = start - buffer;
    const blockEnd = start + duration + buffer;
    const clear = !busy.some((b) => b.start < blockEnd && b.end > blockStart);
    (clear ? open : blocked).push(start);
  }
  return { open, blocked };
}

/** Open slot starts in [from, to): weekly hours, inside the horizon, clear of busy time plus buffers. */
export function openSlots(host: Host, busy: Interval[], from: number, to: number, now: number): number[] {
  return slotSchedule(host, busy, from, to, now).open;
}

/** True when `start` is a slot the host offers at all (ignoring busy time). */
export function isOfferedSlot(host: Host, start: number, now: number): boolean {
  const horizon = bookingHorizon(host, now);
  if (start < horizon.start || start >= horizon.end) return false;
  return candidateSlots(host, start, start + 1).includes(start);
}
