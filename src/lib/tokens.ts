import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Private manage links: "<eventId>.<signature>". Whoever has the link can change that one meeting,
 * the way most booking tools work. No database needed.
 */
function sign(payload: string): string {
  const secret = process.env.BOOKING_TOKEN_SECRET;
  if (!secret || secret.length < 32) throw new Error("BOOKING_TOKEN_SECRET must be set (32+ characters)");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export const manageToken = (eventId: string) => `${eventId}.${sign(eventId)}`;

export function readManageToken(token: string): string | null {
  const [eventId, signature, ...rest] = token.split(".");
  if (!eventId || !signature || rest.length) return null;
  const expected = Buffer.from(sign(eventId));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? eventId : null;
}
