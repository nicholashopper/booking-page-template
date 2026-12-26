import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Theme, themes } from "./themes";

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe.each(Object.entries(themes) as [string, Theme][])("%s", (_, t) => {
  const c = t.colors;
  it.each([
    ["ink on card", c.ink, c.card], ["soft on card", c.soft, c.card], ["main on card", c.main, c.card], ["main on wash", c.main, c.wash],
    ["ink on wash", c.ink, c.wash], ["danger on card", c.danger, c.card], ["text on page", c.onPage, c.page], ["text on main", c.onMain, c.main], ["text on accent", c.onAccent, c.accent],
  ])("%s is readable", (_name, fg, bg) => expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5));
  it("has all its art", () => {
    for (const file of Object.values(t.art)) expect(existsSync(`public${file}`), file).toBe(true);
  });
});
