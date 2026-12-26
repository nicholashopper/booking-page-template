import type { NextRequest } from "next/server";
import { z } from "zod";
import { createBooking, publicBooking } from "@/lib/bookings";
import { isValidTimeZone } from "@/lib/format";
import { errorResponse, json } from "@/lib/http";
import { passesHumanCheck } from "@/lib/turnstile";

const Body = z.object({
  start: z.number().int(),
  way: z.enum(["video", "phone", "inPerson"]),
  // Names go in the event title, so links and line breaks are refused.
  name: z.string().trim().min(1, "Name is required").max(80).refine((s) => !/https?:|www\.|[\r\n<>]/i.test(s), "Use just your name"),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email")),
  notes: z.string().trim().max(800).default(""),
  timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
  website: z.string().optional(), // hidden field that only bots fill in
  turnstileToken: z.string().max(4096).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Invalid request", code: "invalid" }, 400);
  const { website, turnstileToken, ...input } = parsed.data;

  if (website?.trim() || !(await passesHumanCheck(turnstileToken))) {
    return json({ error: "We couldn't confirm you're a person. Reload and try again.", code: "captcha" }, 400);
  }
  try {
    const { booking, token } = await createBooking(input);
    return json({ token, booking: publicBooking(booking) }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
