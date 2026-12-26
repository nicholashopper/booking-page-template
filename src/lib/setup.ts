import "server-only";
import { config } from "@/booking.config";
import { env } from "./env";

const missing = (...names: string[]) => names.filter((n) => !process.env[n]?.trim());

/** What still has to be filled in, for the owner reading /api/health. Names the setting, never its value. */
export function checkSetup() {
  /** Nobody can book until these are fixed. */
  const problems: string[] = [];
  /** Bookings work, but not the way the owner probably meant. */
  const notes: string[] = [];

  if ((process.env.BOOKING_TOKEN_SECRET ?? "").length < 32) problems.push("BOOKING_TOKEN_SECRET is missing or too short. Copy it from .env.local.");
  if (env.provider() === "google") {
    for (const n of missing("HOST_EMAIL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN")) problems.push(`${n} is missing.`);
  }
  if (env.provider() === "mock" && process.env.NODE_ENV === "production" && !process.env.ALLOW_MOCK_IN_PRODUCTION) {
    problems.push("CALENDAR_PROVIDER still says mock, the pretend calendar.");
  }
  const bots = missing("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY");
  if (bots.length === 1) problems.push(`${bots[0]} is missing. The bot check needs both of its settings, or neither.`);

  if (/\/\/(localhost|127\.)/.test(env.siteUrl())) notes.push("NEXT_PUBLIC_SITE_URL is this computer's own address, so links in invites won't work for guests.");
  if (config.ways.includes("phone") && !env.phone()) notes.push("HOST_PHONE is missing, so phone calls aren't offered.");
  if (config.ways.includes("inPerson") && !config.inPersonAddress) notes.push("inPersonAddress is empty, so meeting in person isn't offered.");
  return { problems, notes };
}
