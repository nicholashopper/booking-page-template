import "server-only";

const read = (name: string) => process.env[name]?.trim() || undefined;

/** Goes into every invite. A forgotten localhost would send guests nowhere, so Vercel's and Netlify's own answer wins over it. */
function siteUrl() {
  const set = read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000";
  const vercel = read("VERCEL_PROJECT_PRODUCTION_URL");
  const host = vercel ? `https://${vercel}` : read("NETLIFY") || read("SITE_ID") ? read("URL") : undefined;
  return (/^https?:\/\/(localhost|127\.)/.test(set) && host ? host : set).replace(/\/$/, "");
}

/** Private settings. Read at call time so a missing value fails the request, not the whole build. */
export const env = {
  provider: () => read("CALENDAR_PROVIDER") ?? "google",
  siteUrl,
  hostEmail: () => read("HOST_EMAIL")?.toLowerCase(),
  alsoBusy: () => (read("ALSO_BUSY") ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  phone: () => read("HOST_PHONE"),
  videoLink: () => read("VIDEO_LINK"),
};
