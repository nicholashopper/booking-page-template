import "server-only";

const read = (name: string) => process.env[name]?.trim() || undefined;

/** Private settings. Read at call time so a missing value fails the request, not the whole build. */
export const env = {
  provider: () => read("CALENDAR_PROVIDER") ?? "google",
  siteUrl: () => (read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  hostEmail: () => read("HOST_EMAIL")?.toLowerCase(),
  alsoBusy: () => (read("ALSO_BUSY") ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  phone: () => read("HOST_PHONE"),
  videoLink: () => read("VIDEO_LINK"),
};
