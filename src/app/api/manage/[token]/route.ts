import type { NextRequest } from "next/server";
import { z } from "zod";
import { cancelBooking, publicBooking, rescheduleBooking } from "@/lib/bookings";
import { errorResponse, json } from "@/lib/http";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("reschedule"), start: z.number().int() }),
]);

/** Changes need a POST, so an email scanner opening the link can't cancel a meeting. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request", code: "invalid" }, 400);
  try {
    if (parsed.data.action === "cancel") return json({ booking: publicBooking(await cancelBooking(token), true) });
    return json({ booking: publicBooking(await rescheduleBooking(token, parsed.data.start)) });
  } catch (err) {
    return errorResponse(err);
  }
}
