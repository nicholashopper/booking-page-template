import "server-only";
import { randomUUID } from "node:crypto";
import { config } from "@/booking.config";
import { bookingHorizon, type Interval, isOfferedSlot, slotSchedule } from "./availability";
import { type Booking, calendar, type InviteText, type Way } from "./calendar";
import { env } from "./env";
import { dayKey } from "./format";
import { HELPER_URL } from "./site";
import { manageToken, readManageToken } from "./tokens";

const MINUTE = 60_000;
const DURATION = config.meeting.durationMinutes * MINUTE;
const BUFFER = config.meeting.bufferMinutes * MINUTE;
/** A hold older than this was left behind by a crash. */
const STALE_HOLD = 5 * MINUTE;

type Code = "slot_taken" | "invalid_slot" | "not_found" | "past" | "limit" | "unavailable";

export class BookingError extends Error {
  constructor(message: string, public status: number, public code: Code) {
    super(message);
  }
}
const taken = () => new BookingError("Someone just took that time. Pick another.", 409, "slot_taken");

export const manageUrl = (id: string) => `${env.siteUrl()}/manage#${manageToken(id)}`;

/** Ways to meet that are fully set up. */
export function availableWays(): Way[] {
  return config.ways.filter((w) => (w === "phone" ? !!env.phone() : w === "inPerson" ? !!config.inPersonAddress : true));
}

/** Calendars show event text as HTML, so guest text is escaped before it goes in. */
const plain = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function inviteText(b: Pick<Booking, "guestName" | "guestEmail" | "notes" | "way">, url: string): InviteText {
  const phone = env.phone();
  const location = {
    video: env.videoLink(),
    phone: phone && `Phone: ${phone}`,
    inPerson: config.inPersonAddress || undefined,
  }[b.way];
  return {
    summary: `${config.meeting.title}: ${b.guestName} and ${config.name}`,
    ...(location && { location }),
    description: [
      plain(config.meeting.description),
      `Booked by ${plain(b.guestName)} (${plain(b.guestEmail)}).`,
      b.way === "phone" && phone ? `${plain(b.guestName)}, please call ${config.name} at ${phone}.` : "",
      b.notes ? `Topic:\n${plain(b.notes)}` : "",
      `Need to change it? Reschedule or cancel: ${url}`,
    ].filter(Boolean).join("\n\n"),
  };
}

// ---------------------------------------------------------------------------
// Reading open times

/** Busy time for browsing is reused for a few seconds, so a burst of visitors can't use up the calendar's quota. */
const CACHE_MS = 20_000;
let cached: { at: number; from: number; to: number; busy: Promise<Interval[]> } | undefined;

function browsingBusy(now: number): Promise<Interval[]> {
  if (!cached || now - cached.at > CACHE_MS) {
    const span = bookingHorizon(config, now);
    const from = span.start - BUFFER;
    const to = span.end + DURATION + BUFFER;
    const busy = calendar().busy(from, to);
    cached = { at: now, from, to, busy };
    // Never remember a failure.
    busy.catch(() => (cached = undefined));
  }
  return cached.busy;
}
export const forgetBusy = () => (cached = undefined);

/** Open and taken start times in [from, to). Event details never leave the server. */
export async function listSchedule(from: number, to: number) {
  const now = Date.now();
  const span = bookingHorizon(config, now);
  if (to <= span.start || from >= span.end) return { open: [], blocked: [] };
  return slotSchedule(config, await browsingBusy(now), from, to, now);
}

/** Check one time against the live calendar. Never uses the cache. */
async function assertOpen(start: number, ignore?: Interval) {
  const now = Date.now();
  if (!isOfferedSlot(config, start, now)) throw new BookingError("That time isn't offered.", 400, "invalid_slot");
  let busy = await calendar().busy(start - BUFFER, start + DURATION + BUFFER);
  // Moving a meeting: its own current time doesn't count against it. Exact match only, so a real clash still does.
  if (ignore) busy = busy.filter((b) => b.start !== ignore.start || b.end !== ignore.end);
  if (!slotSchedule(config, busy, start, start + 1, now).open.length) throw taken();
}

// ---------------------------------------------------------------------------
// Claiming a time

/**
 * Put a silent hold on a time, then go ahead only after seeing no other hold or booking there. Two people
 * can pass assertOpen at the same moment, but whoever writes second always sees the first, so at most one
 * goes ahead, before anyone is emailed. When two holds see each other, the lower id waits to see what the
 * other does. Don't settle this by creation time: calendars round it to the second, so it can tie.
 */
async function claim(start: number, ignoreId?: string): Promise<string> {
  const id = randomUUID().replace(/-/g, "");
  const cal = calendar();
  try {
    await cal.hold(id, start, start + DURATION);
    for (let tries = 0; ; tries++) {
      const rivals = (await cal.appEvents(start - BUFFER, start + DURATION + BUFFER)).filter((e) => e.id !== id && e.id !== ignoreId);
      if (!rivals.length) return id;
      if (tries === 6 || rivals.some((e) => !e.isHold || e.id < id)) throw taken();
      await new Promise((r) => setTimeout(r, 500));
    }
  } catch (err) {
    await letGo(id);
    throw err;
  }
}

async function letGo(id: string) {
  try {
    await calendar().release(id);
  } catch (err) {
    console.error("Could not remove a hold; the next health check will:", err);
  }
}

async function assertWithinLimits(email: string, start: number) {
  const now = Date.now();
  const day = 24 * 60 * MINUTE;
  const upcoming = (await calendar().appEvents(now, bookingHorizon(config, now).end + day)).filter((e) => !e.isHold);
  if (upcoming.filter((e) => e.guestEmail === email).length >= config.limits.upcomingPerGuest) {
    throw new BookingError("You already have meetings booked. Use the link in your invite to change one.", 429, "limit");
  }
  const key = dayKey(start, config.timezone);
  if (upcoming.filter((e) => dayKey(e.start, config.timezone) === key).length >= config.limits.perDay) {
    throw new BookingError("That day is full. Pick another.", 409, "slot_taken");
  }
}

// ---------------------------------------------------------------------------
// Booking, moving, cancelling

export interface BookInput {
  start: number;
  name: string;
  email: string;
  notes: string;
  timezone: string;
  way: Way;
}

export async function createBooking(input: BookInput) {
  if (!availableWays().includes(input.way)) throw new BookingError("Pick another way to meet.", 400, "unavailable");
  await assertOpen(input.start);
  await assertWithinLimits(input.email, input.start);

  const id = await claim(input.start);
  const details = {
    id,
    start: input.start,
    end: input.start + DURATION,
    guestName: input.name,
    guestEmail: input.email,
    guestTimezone: input.timezone,
    notes: input.notes,
    way: input.way,
  };
  try {
    const wantsLink = input.way === "video" && !env.videoLink();
    const booking = await calendar().confirm(details, inviteText(details, manageUrl(id)), wantsLink);
    return { booking, token: manageToken(id) };
  } catch (err) {
    // If the answer was lost on the way back, the guest may already have the invite, so tell them it's off.
    await calendar().cancel(id).catch((e) => console.error("Could not undo a failed booking:", e));
    throw err;
  } finally {
    forgetBusy();
  }
}

export async function loadManaged(token: string): Promise<Booking> {
  const id = readManageToken(token);
  const booking = id && (await calendar().get(id));
  if (!booking) throw new BookingError("We couldn't find that meeting. It may have been cancelled.", 404, "not_found");
  return booking;
}

async function loadUpcoming(token: string) {
  const booking = await loadManaged(token);
  if (booking.start <= Date.now()) throw new BookingError("This meeting has already started or passed.", 410, "past");
  return booking;
}

export async function rescheduleBooking(token: string, start: number): Promise<Booking> {
  const booking = await loadUpcoming(token);
  if (start === booking.start) return booking;
  await assertOpen(start, { start: booking.start, end: booking.end });
  const hold = await claim(start, booking.id);
  try {
    return await calendar().move(booking.id, start, start + DURATION);
  } finally {
    await letGo(hold);
    forgetBusy();
  }
}

export async function cancelBooking(token: string): Promise<Booking> {
  const booking = await loadUpcoming(token);
  await calendar().cancel(booking.id);
  forgetBusy();
  return booking;
}

/** For /api/health: prove the calendar can be read, and clear holds left behind by a crash. */
export async function checkHealth() {
  const now = Date.now();
  await calendar().busy(now, now + 60 * MINUTE);
  const old = (await calendar().appEvents(now, bookingHorizon(config, now).end)).filter((e) => e.isHold && now - e.createdAt > STALE_HOLD);
  for (const e of old) await letGo(e.id);
  return { staleHoldsCleared: old.length };
}

// ---------------------------------------------------------------------------
// What the browser is allowed to see

export function publicBooking(b: Booking, cancelled = false) {
  return {
    start: b.start,
    end: b.end,
    guestName: b.guestName,
    guestEmail: b.guestEmail,
    guestTimezone: b.guestTimezone,
    way: b.way,
    videoUrl: cancelled || b.way !== "video" ? undefined : (b.videoUrl ?? env.videoLink()),
    cancelled,
    past: b.start <= Date.now(),
  };
}
export type PublicBooking = ReturnType<typeof publicBooking>;

export function publicPage() {
  const { name, tagline, headline, timezone, meeting } = config;
  return {
    name,
    tagline,
    headline,
    timezone,
    ways: availableWays(),
    title: meeting.title,
    description: meeting.description,
    durationMinutes: meeting.durationMinutes,
    windowDays: meeting.windowDays,
    /** Trying things out: say so, or it looks as if invites really went out. */
    pretend: !HELPER_URL && env.provider() === "mock",
  };
}
export type PublicPage = ReturnType<typeof publicPage>;
