import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkSetup } from "./setup";

const all = {
  BOOKING_TOKEN_SECRET: "t".repeat(40), CALENDAR_PROVIDER: "google", HOST_EMAIL: "sam@example.com", HOST_PHONE: "555-0100", NEXT_PUBLIC_SITE_URL: "https://sam.example.com",
  GOOGLE_CLIENT_ID: "id-value", GOOGLE_CLIENT_SECRET: "secret-value", GOOGLE_REFRESH_TOKEN: "refresh-value", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "", TURNSTILE_SECRET_KEY: "",
};
beforeEach(() => Object.entries(all).forEach(([k, v]) => vi.stubEnv(k, v)));
afterEach(() => vi.unstubAllEnvs());

it("is happy when everything is filled in", () => expect(checkSetup()).toEqual({ problems: [], notes: [] }));

it.each(["BOOKING_TOKEN_SECRET", "HOST_EMAIL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN"])("names %s when it was forgotten, and never shows a value", (name) => {
  vi.stubEnv(name, "");
  expect(checkSetup().problems).toEqual([expect.stringContaining(name)]);
  expect(JSON.stringify(checkSetup())).not.toMatch(/-value|tttt|sam@/);
});

it("notices half a bot check, the pretend calendar on a live site, and a forgotten phone number", () => {
  vi.stubEnv("TURNSTILE_SECRET_KEY", "x");
  vi.stubEnv("CALENDAR_PROVIDER", "mock");
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("HOST_PHONE", "");
  expect(checkSetup().problems).toHaveLength(2);
  expect(checkSetup().notes).toEqual([expect.stringContaining("HOST_PHONE")]);
});
