import type { BookInput, PublicBooking } from "./bookings";
import { BASE_PATH, HELPER_URL } from "./site";

/** Every question the page asks, put to its own server or to the owner's Google helper. */

export class Refused extends Error {
  constructor(message: string, public taken = false) {
    super(message);
  }
}

async function ask<T>(what: "slots" | "bookings" | "manage", { query, body }: { query?: Record<string, string>; body?: object }): Promise<T> {
  let status: number;
  let data: T & { error?: string; status?: number };
  try {
    // The helper takes plain text: a JSON label would make the browser ask permission first, which Google scripts can't answer.
    const url = HELPER_URL ? `${HELPER_URL}?${new URLSearchParams({ do: what, ...query })}` : `${BASE_PATH}/api/${what}${query ? `?${new URLSearchParams(query)}` : ""}`;
    const res = await fetch(url, {
      ...(body && { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": HELPER_URL ? "text/plain" : "application/json" } }),
      ...(HELPER_URL && { credentials: "omit" }),
    });
    data = await res.json();
    status = HELPER_URL ? (data.status ?? 500) : res.status; // Google scripts always answer 200, so the helper puts the real result inside
  } catch {
    throw new Refused("The calendar can't be reached right now. Try again in a minute.");
  }
  if (status >= 400) throw new Refused(data.error ?? "Something went wrong. Try again.", status === 409);
  return data;
}

export const getTimes = (from: string, to: string) => ask<{ slots: number[]; blocked: number[] }>("slots", { query: { from, to } });

export const book = (body: BookInput & { website: string; turnstileToken?: string }) =>
  ask<{ token: string; booking: PublicBooking }>("bookings", { body });

const manage = async (body: object) => (await ask<{ booking: PublicBooking }>("manage", { body })).booking;
export const openMeeting = (token: string) => manage({ action: "open", token });
export const moveMeeting = (token: string, start: number) => manage({ action: "reschedule", token, start });
export const cancelMeeting = (token: string) => manage({ action: "cancel", token });
