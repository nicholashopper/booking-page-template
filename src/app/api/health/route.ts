import { checkHealth } from "@/lib/bookings";
import { errorResponse, json } from "@/lib/http";
import { checkSetup } from "@/lib/setup";
import { hasWorkingKey } from "@/lib/turnstile";

export const dynamic = "force-dynamic";

/**
 * 200 when people can book, 503 when they can't. Point a free uptime monitor at this address so you hear
 * about an expired sign-in before your guests do. Open it yourself to see which setting is missing.
 */
let last: { at: number; res: Promise<unknown> } | undefined;

export async function GET() {
  const { problems, notes } = checkSetup();
  if (problems.length) return json({ ok: false, problems, notes }, 503);
  try {
    if (!last || Date.now() - last.at > 60_000) last = { at: Date.now(), res: checkHealth() };
    await last.res;
    if (!(await hasWorkingKey())) return json({ ok: false, problems: ["TURNSTILE_SECRET_KEY is wrong, so nobody can book."], notes }, 503);
    return json({ ok: true, notes });
  } catch (err) {
    return errorResponse(err);
  }
}
