import "server-only";
import { randomUUID } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import type { Interval } from "../availability";
import { env } from "../env";
import { type AppEvent, type Booking, type CalendarClient, CalendarUnavailableError, type Way } from "./types";

const API = "https://www.googleapis.com/calendar/v3";
const TIMEOUT_MS = 8_000;
const iso = (ms: number) => new Date(ms).toISOString();

let client: OAuth2Client | undefined;

async function accessToken(): Promise<string> {
  if (!client) {
    const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret, GOOGLE_REFRESH_TOKEN: refresh_token } = process.env;
    if (!clientId || !clientSecret || !refresh_token) throw new CalendarUnavailableError("Google settings are missing");
    client = new OAuth2Client({ clientId, clientSecret });
    client.setCredentials({ refresh_token });
  }
  try {
    const { token } = await client.getAccessToken();
    if (!token) throw new Error("no token returned");
    return token;
  } catch (err) {
    // invalid_grant here means the sign-in expired or was revoked: run npm run connect-google again.
    throw new CalendarUnavailableError(`Google sign-in failed: ${(err as Error).message}`);
  }
}

class NotFound extends Error {}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken();
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new CalendarUnavailableError(`Google did not answer: ${(err as Error).message}`);
  }
  if (res.status === 404 || res.status === 410) throw new NotFound();
  if (!res.ok) throw new CalendarUnavailableError(`Google Calendar ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

interface GEvent {
  id: string;
  status: string;
  created?: string;
  hangoutLink?: string;
  start: { dateTime?: string };
  end: { dateTime?: string };
  extendedProperties?: { private?: Record<string, string> };
}

function hostEmail() {
  const email = env.hostEmail();
  if (!email) throw new CalendarUnavailableError("HOST_EMAIL is not set");
  return email;
}
const events = () => `/calendars/${encodeURIComponent(hostEmail())}/events`;
const one = (id: string) => `${events()}/${encodeURIComponent(id)}`;

function toBooking(e: GEvent): Booking | null {
  const p = e.extendedProperties?.private;
  if (e.status === "cancelled" || p?.bookingPage !== "booking" || !e.start.dateTime || !e.end.dateTime) return null;
  return {
    id: e.id,
    start: Date.parse(e.start.dateTime),
    end: Date.parse(e.end.dateTime),
    guestName: p.guestName ?? "",
    guestEmail: p.guestEmail ?? "",
    guestTimezone: p.guestTimezone ?? "UTC",
    notes: p.notes ?? "",
    way: (p.way as Way) ?? "video",
    videoUrl: e.hangoutLink,
  };
}

function mustBeBooking(e: GEvent): Booking {
  const b = toBooking(e);
  if (!b) throw new CalendarUnavailableError("Google returned an event without booking details");
  return b;
}

const STRETCH = 60 * 86_400_000;

export const google: CalendarClient = {
  async busy(from, to) {
    const ids = [...new Set([hostEmail(), ...env.alsoBusy()])];
    // Google refuses to answer for much more than 90 days at once.
    if (to - from > STRETCH) return (await Promise.all([google.busy(from, from + STRETCH), google.busy(from + STRETCH, to)])).flat();
    const data = await call<{ calendars: Record<string, { busy?: { start: string; end: string }[]; errors?: unknown[] }> }>("/freeBusy", {
      method: "POST",
      body: JSON.stringify({ timeMin: iso(from), timeMax: iso(to), items: ids.map((id) => ({ id })) }),
    });
    const out: Interval[] = [];
    for (const id of ids) {
      const cal = data.calendars[id];
      // A calendar we can't read must never look free.
      if (!cal || cal.errors?.length) throw new CalendarUnavailableError(`Cannot read a calendar: ${JSON.stringify(cal?.errors)}`);
      for (const b of cal.busy ?? []) out.push({ start: Date.parse(b.start), end: Date.parse(b.end) });
    }
    return out;
  },

  async hold(id, start, end) {
    await call<GEvent>(`${events()}?sendUpdates=none`, {
      method: "POST",
      body: JSON.stringify({
        id,
        summary: "Hold: someone is booking this time",
        start: { dateTime: iso(start) },
        end: { dateTime: iso(end) },
        extendedProperties: { private: { bookingPage: "hold" } },
      }),
    });
  },

  async confirm(b, invite, makeVideoLink) {
    return mustBeBooking(
      await call<GEvent>(`${one(b.id)}?conferenceDataVersion=1&sendUpdates=all`, {
        method: "PATCH",
        body: JSON.stringify({
          ...invite,
          attendees: [{ email: b.guestEmail, displayName: b.guestName }],
          ...(makeVideoLink && {
            conferenceData: { createRequest: { requestId: randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } },
          }),
          extendedProperties: {
            private: {
              bookingPage: "booking",
              guestName: b.guestName,
              guestEmail: b.guestEmail,
              guestTimezone: b.guestTimezone,
              notes: b.notes.slice(0, 900), // Google allows 1024 characters per value
              way: b.way,
            },
          },
        }),
      }),
    );
  },

  async release(id) {
    try {
      await call<void>(`${one(id)}?sendUpdates=none`, { method: "DELETE" });
    } catch (err) {
      if (!(err instanceof NotFound)) throw err;
    }
  },

  async get(id) {
    try {
      return toBooking(await call<GEvent>(one(id)));
    } catch (err) {
      if (err instanceof NotFound) return null;
      throw err;
    }
  },

  async move(id, start, end) {
    return mustBeBooking(
      await call<GEvent>(`${one(id)}?sendUpdates=all`, {
        method: "PATCH",
        body: JSON.stringify({ start: { dateTime: iso(start) }, end: { dateTime: iso(end) } }),
      }),
    );
  },

  async cancel(id) {
    try {
      await call<void>(`${one(id)}?sendUpdates=all`, { method: "DELETE" });
    } catch (err) {
      if (!(err instanceof NotFound)) throw err;
    }
  },

  async appEvents(from, to) {
    const found: AppEvent[] = [];
    // Holds before bookings: a hold that is confirmed between the two reads then still shows up in one.
    for (const kind of ["hold", "booking"]) {
      let pageToken: string | undefined;
      do {
        const q = new URLSearchParams({
          timeMin: iso(from),
          timeMax: iso(to),
          singleEvents: "true",
          privateExtendedProperty: `bookingPage=${kind}`,
          ...(pageToken && { pageToken }),
        });
        const page = await call<{ items: GEvent[]; nextPageToken?: string }>(`${events()}?${q}`);
        for (const e of page.items) {
          if (e.status === "cancelled" || !e.start.dateTime || !e.end.dateTime) continue;
          found.push({
            id: e.id,
            start: Date.parse(e.start.dateTime),
            end: Date.parse(e.end.dateTime),
            createdAt: Date.parse(e.created ?? "") || 0,
            isHold: kind === "hold",
            guestEmail: e.extendedProperties?.private?.guestEmail,
          });
        }
        pageToken = page.nextPageToken;
      } while (pageToken);
    }
    return found;
  },
};
