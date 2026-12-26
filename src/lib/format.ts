/** Date/time formatting shared by server (emails, invite text) and client (picker). */

export function formatRange(start: number, end: number, timeZone: string) {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(start);
  const t = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  return { date, time: `${t.format(start)} – ${t.format(end)}`, zone: zoneLabel(timeZone, start) };
}

/** "Central Time" style label with the current offset, e.g. "Central Time (GMT-5)". */
export function zoneLabel(timeZone: string, at: number = Date.now()): string {
  const parts = (style: "long" | "shortOffset") =>
    new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: style })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName")?.value ?? timeZone;
  const long = parts("long").replace(/ (Standard|Daylight) /, " ");
  // Some browsers have no name for a zone and answer "GMT+00:00". Its city says more.
  const name = long.startsWith("GMT") ? timeZone.split("/").pop()!.replace(/_/g, " ") : long;
  return `${name} (${parts("shortOffset")})`;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "YYYY-MM-DD" of an instant in a timezone. */
export function dayKey(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}
