import "server-only";

/** Cloudflare's "are you human" check. Off only when neither key is set; half a setup is an error. */
export async function passesHumanCheck(token: string | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (!secret && !siteKey) return true;
  if (!secret) {
    console.error("TURNSTILE_SECRET_KEY is missing but the site key is set");
    return false;
  }
  if (!token) return false;
  try {
    return (await askCloudflare(secret, token)).success === true;
  } catch (err) {
    console.error("Turnstile check failed:", err);
    return false;
  }
}

async function askCloudflare(secret: string, response: string) {
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, response }),
    signal: AbortSignal.timeout(8_000),
  });
  return (await res.json()) as { success?: boolean; "error-codes"?: string[] };
}

/** A wrong key turns every guest away, so /api/health looks for that. */
export async function hasWorkingKey(): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  return !secret || !(await askCloudflare(secret, "health-check"))["error-codes"]?.includes("invalid-input-secret");
}
