import "server-only";
import { env } from "../env";
import { google } from "./google";
import { mock } from "./mock";
import { type CalendarClient, CalendarUnavailableError } from "./types";

export * from "./types";

/** Add other services here: see docs/calendars.md. */
const PROVIDERS: Record<string, CalendarClient> = { google, mock };

export function calendar(): CalendarClient {
  const name = env.provider();
  const client = PROVIDERS[name];
  if (!client) throw new CalendarUnavailableError(`CALENDAR_PROVIDER "${name}" is not set up yet. See docs/calendars.md`);
  // A pretend calendar on a live site would accept bookings nobody ever sees.
  if (name === "mock" && process.env.NODE_ENV === "production" && !process.env.ALLOW_MOCK_IN_PRODUCTION) {
    throw new CalendarUnavailableError("The pretend calendar can't be used on a live site. Set CALENDAR_PROVIDER.");
  }
  return client;
}
