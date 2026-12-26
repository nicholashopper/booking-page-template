import type { NextRequest } from "next/server";
import { z } from "zod";
import { cancelBooking, loadManaged, publicBooking, rescheduleBooking } from "@/lib/bookings";
import { errorResponse, json } from "@/lib/http";

const token = z.string().max(300);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open"), token }),
  z.object({ action: z.literal("cancel"), token }),
  z.object({ action: z.literal("reschedule"), token, start: z.number().int() }),
]);

/** Everything a private link can do. Always a POST, so an email scanner opening the link can't cancel a meeting. */
export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request", code: "invalid" }, 400);
  const p = parsed.data;
  try {
    if (p.action === "open") return json({ booking: publicBooking(await loadManaged(p.token)) });
    if (p.action === "cancel") return json({ booking: publicBooking(await cancelBooking(p.token), true) });
    return json({ booking: publicBooking(await rescheduleBooking(p.token, p.start)) });
  } catch (err) {
    return errorResponse(err);
  }
}
