import "server-only";
import { NextResponse } from "next/server";
import { BookingError } from "./bookings";
import { CalendarUnavailableError } from "./calendar";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Turn errors into answers. Anything unexpected is logged on the server and hidden from visitors. */
export function errorResponse(err: unknown) {
  if (err instanceof BookingError) return json({ error: err.message, code: err.code }, err.status);
  if (err instanceof CalendarUnavailableError) {
    console.error("Calendar unavailable:", err.message);
    return json({ error: "The calendar can't be reached right now. Try again in a minute.", code: "calendar_unavailable" }, 503, { "Retry-After": "60" });
  }
  console.error("Unexpected error:", err);
  return json({ error: "Something went wrong on our side.", code: "server_error" }, 500);
}
