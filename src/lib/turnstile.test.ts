import { afterEach, expect, it, vi } from "vitest";
import { hasWorkingKey } from "@/lib/turnstile";

const answer = (codes: string[]) => vi.stubGlobal("fetch", async () => Response.json({ success: false, "error-codes": codes }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("tells a wrong key from a made-up answer", async () => {
  vi.stubEnv("TURNSTILE_SECRET_KEY", "x");
  answer(["invalid-input-secret"]);
  expect(await hasWorkingKey()).toBe(false);
  answer(["invalid-input-response"]);
  expect(await hasWorkingKey()).toBe(true);
});

it("asks nobody when the bot check is off", async () => {
  vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  vi.stubGlobal("fetch", () => { throw new Error("no call expected"); });
  expect(await hasWorkingKey()).toBe(true);
});
