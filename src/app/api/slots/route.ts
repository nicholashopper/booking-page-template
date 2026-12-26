import type { NextRequest } from "next/server";
import { listSchedule } from "@/lib/bookings";
import { errorResponse, json } from "@/lib/http";

const MAX_RANGE = 45 * 24 * 60 * 60_000;

/** GET ?from=<iso>&to=<iso> → { slots, blocked }: start times in epoch ms. */
export async function GET(req: NextRequest) {
  const from = Date.parse(req.nextUrl.searchParams.get("from") ?? "");
  const to = Date.parse(req.nextUrl.searchParams.get("to") ?? "");
  if (Number.isNaN(from) || Number.isNaN(to) || to <= from || to - from > MAX_RANGE) {
    return json({ error: "Pass a from/to range of 45 days or less" }, 400);
  }
  try {
    const { open, blocked } = await listSchedule(from, to);
    return json({ slots: open, blocked });
  } catch (err) {
    return errorResponse(err);
  }
}
