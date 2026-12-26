import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "@/booking.config";
import * as lib from "./bookings";
import { calendar } from "./calendar";
import { mockRows } from "./calendar/mock";
import { manageToken, readManageToken } from "./tokens";

const DAY = 86_400_000;
let slots: number[];

const input = (start: number, email = "guest@example.com") => ({ start, name: "Guest", email, notes: "", timezone: "UTC", way: "video" as const });
const eventsAt = async (t: number) => (await calendar().appEvents(t, t + 60_000)).length;

beforeEach(async () => {
  vi.stubEnv("CALENDAR_PROVIDER", "mock");
  vi.stubEnv("BOOKING_TOKEN_SECRET", "t".repeat(40));
  vi.stubEnv("HOST_PHONE", "555-0100");
  mockRows.clear();
  lib.forgetBusy();
  const now = Date.now();
  slots = (await lib.listSchedule(now, now + 25 * DAY)).open;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("booking", () => {
  it("books a time, closes it, and signs a private link", async () => {
    const { booking, token } = await lib.createBooking(input(slots[0]));
    expect(readManageToken(token)).toBe(booking.id);
    await expect(lib.createBooking(input(slots[0], "b@example.com"))).rejects.toMatchObject({ code: "slot_taken" });
  });

  it("gives a time to exactly one of several people who ask at once", async () => {
    const results = await Promise.allSettled(["a", "b", "c", "d"].map((n) => lib.createBooking(input(slots[0], `${n}@example.com`))));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await eventsAt(slots[0])).toBe(1);
  });

  it("never double-books when calendar answers are slow and creation times tie", async () => {
    const cal = calendar();
    const [hold, list] = [cal.hold.bind(cal), cal.appEvents.bind(cal)];
    const pause = () => new Promise((r) => setTimeout(r, Math.random() * 12));
    vi.spyOn(cal, "hold").mockImplementation(async (...a) => {
      await pause();
      await hold(...a);
      await pause();
    });
    vi.spyOn(cal, "appEvents").mockImplementation(async (...a) => {
      await pause();
      const found = (await list(...a)).map((e) => ({ ...e, createdAt: 0 }));
      await pause();
      return found;
    });
    const days = [...new Map(slots.map((s) => [new Date(s).toISOString().slice(0, 10), s])).values()].slice(0, 12);
    const wins = await Promise.all(
      days.map(async (s, d) => {
        const all = await Promise.allSettled([1, 2, 3, 4].map((n) => lib.createBooking(input(s, `g${d}-${n}@example.com`))));
        return all.filter((r) => r.status === "fulfilled").length;
      }),
    );
    expect(Math.max(...wins)).toBe(1);
  }, 20_000);

  it("leaves nothing behind, and invites nobody, when the calendar fails mid-booking", async () => {
    const confirm = vi.spyOn(calendar(), "confirm");
    vi.spyOn(calendar(), "appEvents").mockResolvedValueOnce([]).mockRejectedValueOnce(new Error("503"));
    await expect(lib.createBooking(input(slots[0]))).rejects.toThrow("503");
    expect(confirm).not.toHaveBeenCalled();
    expect(await eventsAt(slots[0])).toBe(0);
  });

  it("caps how many meetings one email address can hold", async () => {
    const far = slots.filter((_, i) => i % 8 === 0);
    for (let i = 0; i < config.limits.upcomingPerGuest; i++) await lib.createBooking(input(far[i]));
    await expect(lib.createBooking(input(far[config.limits.upcomingPerGuest]))).rejects.toMatchObject({ code: "limit" });
  });

  it("refuses times that were never offered", async () => {
    await expect(lib.createBooking(input(slots[0] + 60_000))).rejects.toMatchObject({ code: "invalid_slot" });
  });
});

describe("changing a booking", () => {
  it("lets only one of two people move into the same time", async () => {
    const [a, b, target] = [slots[0], slots[8], slots[16]];
    const x = await lib.createBooking(input(a, "a@example.com"));
    const y = await lib.createBooking(input(b, "b@example.com"));
    const results = await Promise.allSettled([lib.rescheduleBooking(x.token, target), lib.rescheduleBooking(y.token, target)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await eventsAt(target)).toBe(1);
  });

  it("frees the old time and keeps the same link", async () => {
    const { token } = await lib.createBooking(input(slots[0]));
    expect((await lib.rescheduleBooking(token, slots[8])).start).toBe(slots[8]);
    expect(await eventsAt(slots[0])).toBe(0);
    expect((await lib.loadManaged(token)).start).toBe(slots[8]);
  });

  it("won't move or delete a meeting that already happened", async () => {
    const { booking, token } = await lib.createBooking(input(slots[0]));
    const row = mockRows.get(booking.id)!;
    row.booking = { ...row.booking!, start: Date.now() - DAY, end: Date.now() - DAY + 1 };
    await expect(lib.rescheduleBooking(token, slots[8])).rejects.toMatchObject({ code: "past" });
    await expect(lib.cancelBooking(token)).rejects.toMatchObject({ code: "past" });
    expect(mockRows.has(booking.id)).toBe(true);
  });

  it("rejects a link that has been tampered with", async () => {
    await expect(lib.loadManaged(`${manageToken("a").replace("a.", "b.")}`)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("safety", () => {
  it("shows an error, never open times, when the calendar can't be read", async () => {
    lib.forgetBusy();
    vi.stubEnv("MOCK_CALENDAR_DOWN", "1");
    await expect(lib.listSchedule(Date.now(), Date.now() + 7 * DAY)).rejects.toThrow("down");
  });

  it("asks the calendar once for a burst of visitors, and not at all outside the booking window", async () => {
    lib.forgetBusy();
    const busy = vi.spyOn(calendar(), "busy");
    await Promise.all(Array.from({ length: 20 }, () => lib.listSchedule(Date.now(), Date.now() + 7 * DAY)));
    await lib.listSchedule(0, DAY);
    expect(busy).toHaveBeenCalledTimes(1);
  });

  it("never puts working HTML from a guest into an invite", () => {
    const t = lib.inviteText({ guestName: "<b>X</b>", guestEmail: "x@example.com", notes: '<a href="https://evil.example">Verify</a>', way: "video" }, "https://x/m");
    expect(t.description).not.toMatch(/<a |<b>/);
  });

  it("offers a phone call only when there is a number, and never sends the number to the browser", async () => {
    expect(lib.publicPage().ways).toContain("phone");
    const { booking } = await lib.createBooking({ ...input(slots[0]), way: "phone" });
    expect(JSON.stringify([lib.publicBooking(booking), lib.publicPage()])).not.toContain("555-0100");
    vi.stubEnv("HOST_PHONE", "");
    expect(lib.publicPage().ways).not.toContain("phone");
  });

  it("clears holds left behind by a crash", async () => {
    await calendar().hold("stale", slots[0], slots[0] + 1_800_000);
    mockRows.get("stale")!.createdAt -= 10 * 60_000;
    expect(await lib.checkHealth()).toEqual({ staleHoldsCleared: 1 });
  });
});
