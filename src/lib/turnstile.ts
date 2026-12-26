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
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(8_000),
    });
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch (err) {
    console.error("Turnstile check failed:", err);
    return false;
  }
}
