import { checkHealth } from "@/lib/bookings";
import { errorResponse, json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * 200 when the calendar can be read, 503 when it can't. Point a free uptime monitor at this address so
 * you hear about an expired sign-in before your guests do.
 */
let last: { at: number; res: Promise<unknown> } | undefined;

export async function GET() {
  try {
    if (!last || Date.now() - last.at > 60_000) last = { at: Date.now(), res: checkHealth() };
    await last.res;
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
