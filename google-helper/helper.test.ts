import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "@/booking.config";
import { type Host, slotSchedule } from "@/lib/availability";

/** The helper runs on Google's servers, so these tests give it a pretend Google and compare it with the page's own rules. */
type Ev = { id: string; status?: string; start: { dateTime: string }; end: { dateTime: string }; description?: string; attendees?: { email: string }[]; extendedProperties?: { private: Record<string, string> } };
const source = readFileSync("google-helper/Code.js", "utf8");
let events: Map<string, Ev>;
let down: boolean;
let cloudflare: object;

function start(host: Host, more = {}) {
  const props = new Map<string, string>();
  const overlaps = (e: Ev, o: { timeMin: string; timeMax: string }) => Date.parse(e.start.dateTime) < Date.parse(o.timeMax) && Date.parse(e.end.dateTime) > Date.parse(o.timeMin);
  const tooLong = (q: { timeMin: string; timeMax: string }) => {
    if (Date.parse(q.timeMax) - Date.parse(q.timeMin) > 91 * DAY) throw new Error("The requested time range is too long.");
  };
  const settings = { site: "https://sam.pages.dev", calendar: "me@example.com", alsoBusy: [], name: "Sam", limits: { upcomingPerGuest: 2, perDay: 6 }, ways: ["video", "phone"], phone: "555-0100", videoLink: "", inPersonAddress: "", turnstileSecret: "", ...host, ...more };
  const google = {
    console: { error: () => {} },
    UrlFetchApp: { fetch: () => ({ getContentText: () => JSON.stringify(cloudflare) }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (text: string) => ({ text, setMimeType() { return this; } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v) }) },
    Utilities: {
      getUuid: () => randomUUID(),
      computeHmacSha256Signature: (v: string, k: string) => createHmac("sha256", k).update(v).digest(),
      base64EncodeWebSafe: (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
      formatDate(d: Date, timeZone: string, pattern: string) {
        if (pattern !== "Z") return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
        const [, sign = "+", h = "0", m = "0"] = /GMT(?:([+-])(\d+):?(\d+)?)?/.exec(new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" }).format(d))!;
        return `${sign}${h.padStart(2, "0")}${m.padStart(2, "0")}`;
      },
    },
    Calendar: {
      Freebusy: {
        query: (q: { timeMin: string; timeMax: string; items: { id: string }[] }) => (tooLong(q), {
          calendars: Object.fromEntries(q.items.map(({ id }) => [id, down ? { errors: [{ reason: "notFound" }] } : { busy: [...events.values()].filter((e) => overlaps(e, q)).map((e) => ({ start: e.start.dateTime, end: e.end.dateTime })) }])),
        }),
      },
      Events: {
        insert: (e: Ev) => (events.set(e.id, e), { ...e, hangoutLink: "https://meet.google.com/x" }),
        get(_: string, id: string) { if (!events.has(id)) throw new Error("API call to calendar.events.get failed with error: Not Found"); return events.get(id); },
        patch: (p: Partial<Ev>, _: string, id: string) => Object.assign(events.get(id)!, p),
        remove: (_: string, id: string) => void events.delete(id),
        list: (_: string, o: { timeMin: string; timeMax: string }) => ({ items: [...events.values()].filter((e) => e.extendedProperties && overlaps(e, o)) }),
      },
    },
  };
  const box = vm.createContext({ ...google, Date, URL });
  vm.runInContext(source.replace(/^const SETTINGS = \{\};.*$/m, `const SETTINGS = ${JSON.stringify(settings)};`), box);
  const call = (what: string, body?: object, parameter = {}) =>
    JSON.parse((body ? box.doPost({ parameter: { do: what }, postData: { contents: JSON.stringify(body) } }) : box.doGet({ parameter: { do: what, ...parameter } })).text);
  return { call, times: (from: number, to: number) => call("slots", undefined, { from: new Date(from).toISOString(), to: new Date(to).toISOString() }) };
}

const host: Host = { meeting: config.meeting, timezone: config.timezone, weeklyHours: config.weeklyHours };
const DAY = 86_400_000;
const guest = (start: number, email = "ana@example.com") => ({ start, way: "video", name: "Ana", email, notes: "<b>hi</b>", timezone: "Europe/Madrid", website: "" });

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2027-03-10T15:00:00Z"), toFake: ["Date"] });
  events = new Map();
  down = false;
});

describe("the Google helper", () => {
  it.each([
    ["America/New_York", "2027-03-10"], ["America/New_York", "2026-10-28"], ["Europe/London", "2027-03-20"], ["Asia/Kolkata", "2027-06-01"],
    ["Australia/Lord_Howe", "2027-03-29"], ["Pacific/Auckland", "2026-09-20"], ["America/St_Johns", "2027-03-08"], ["UTC", "2027-01-01"],
  ])("offers the same times as the page's own rules in %s from %s", (timezone, day) => {
    const now = Date.parse(`${day}T09:07:00Z`);
    vi.setSystemTime(now);
    const h: Host = { ...host, timezone, weeklyHours: [0, 1, 2, 3, 4, 5, 6].flatMap((d) => [{ day: d, start: "06:30", end: "12:00" }, { day: d, start: "13:00", end: "23:30" }]) };
    const lunch = { start: now + 3 * DAY, end: now + 3 * DAY + 3_600_000 };
    events.set("x", { id: "x", start: { dateTime: new Date(lunch.start).toISOString() }, end: { dateTime: new Date(lunch.end).toISOString() } });
    const mine = slotSchedule(h, [lunch], now, now + 31 * DAY, now);
    const theirs = start(h).times(now, now + 31 * DAY);
    expect(mine.open.length).toBeGreaterThan(500);
    expect(theirs).toEqual({ status: 200, slots: mine.open, blocked: mine.blocked });
  });

  it("reads the calendar in stretches when people can book far ahead", () => {
    const now = Date.now();
    const party = { start: now + 170 * DAY, end: now + 171 * DAY };
    events.set("x", { id: "x", start: { dateTime: new Date(party.start).toISOString() }, end: { dateTime: new Date(party.end).toISOString() } });
    const h: Host = { ...host, meeting: { ...host.meeting, windowDays: 200 } };
    const mine = slotSchedule(h, [party], now + 150 * DAY, now + 190 * DAY, now);
    expect(mine.blocked.length).toBeGreaterThan(2);
    expect(start(h).times(now + 150 * DAY, now + 190 * DAY)).toEqual({ status: 200, slots: mine.open, blocked: mine.blocked });
  });

  it("books, refuses the same time twice, moves, and cancels", () => {
    const { call, times } = start(host);
    const open = times(Date.now(), Date.now() + 20 * DAY).slots as number[];
    const made = call("bookings", guest(open[10]));
    expect(made).toMatchObject({ status: 201, booking: { guestName: "Ana", videoUrl: "https://meet.google.com/x" } });
    const saved = [...events.values()][0];
    expect(saved.description).toContain(`https://sam.pages.dev/manage/#${made.token}`);
    expect(saved.description).toContain("&lt;b&gt;hi");
    expect(call("bookings", guest(open[10], "bo@example.com")).status).toBe(409);
    expect(call("manage", { action: "open", token: made.token }).booking.start).toBe(open[10]);
    expect(call("manage", { action: "reschedule", token: made.token, start: open[40] }).booking.start).toBe(open[40]);
    expect(call("manage", { action: "cancel", token: made.token })).toMatchObject({ status: 200, booking: { cancelled: true } });
    expect(events.size).toBe(0);
    expect(call("manage", { action: "open", token: made.token }).status).toBe(404);
  });

  it("refuses bad input, forged links, meetings that have passed, and more than the limit", () => {
    const { call, times } = start(host);
    const open = times(Date.now(), Date.now() + 20 * DAY).slots as number[];
    for (const bad of [{ name: "Win https://x.co" }, { name: " " }, { email: "nope" }, { way: "inPerson" }, { website: "bot" }, { start: open[0] + 60_000 }, { start: "1" }, { timezone: "<x>" }, { notes: "x".repeat(801) }]) {
      expect(call("bookings", { ...guest(open[10]), ...bad }).status, JSON.stringify(bad)).toBe(400);
    }
    expect(call("manage", { action: "cancel", token: "abc.def" }).status).toBe(404);
    const { token } = call("bookings", guest(open[10]));
    expect(call("manage", { action: "cancel", token: `${token.slice(0, -4)}AAAA` }).status).toBe(404);
    expect(call("bookings", guest(open[40])).status).toBe(201);
    expect(call("bookings", guest(open[60])).status).toBe(429);
    vi.setSystemTime(open[10] + 1);
    expect(call("manage", { action: "cancel", token }).status).toBe(410);
  });

  it("shows an error, never open times, when a calendar can't be read", () => {
    down = true;
    const { call, times } = start(host);
    expect(times(Date.now(), Date.now() + DAY)).toEqual({ status: 503, error: expect.any(String) });
    expect(call("health").status).toBe(503);
  });

  it("notices a wrong bot check key before guests do", () => {
    const { call } = start(host, { turnstileSecret: "x" });
    cloudflare = { success: false, "error-codes": ["invalid-input-secret"] };
    expect(call("health").status).toBe(503);
    cloudflare = { success: false, "error-codes": ["invalid-input-response"] };
    expect(call("health").ok).toBe(true);
  });
});
