import { BASE_PATH } from "@/lib/site";

/**
 * The eight looks. Each one is colours, two fonts, a page layout, a way to pick a day, and a set of art
 * made in Midjourney: one wide scene, nine icons in a strip, and two small pictures.
 *
 * To make your own, follow "Add it to the page" in docs/art.md. `npm test` checks that the text stays
 * readable and that every picture exists.
 */
export interface Art {
  /** One wide or tall picture. */
  scene: string;
  /** Nine square icons side by side on a clear background, in the order of `iconNames`. Without it, plain line icons are used. */
  icons?: string;
  /** Small picture shown until a day is picked. */
  pick?: string;
  /** Small picture on the "You're booked" screen. */
  booked?: string;
  favicon?: string;
}

export const iconNames = ["calendar", "clock", "globe", "video", "phone", "pin", "envelope", "brush", "check"] as const;
export type IconName = (typeof iconNames)[number];

export interface Theme {
  name: string;
  suits: string;
  art: Art;
  /**
   * fade: scene across the top, melting into the page. full: scene behind everything, card in the middle.
   * full-left / full-right: the same, card to one side. photo-left / photo-right: a tall photo down one side.
   * poster: a framed picture with the card overlapping it. On a phone the scene is always a band at the top.
   */
  layout: "fade" | "full" | "full-left" | "full-right" | "photo-left" | "photo-right" | "poster";
  /** The part of the scene to keep when it is cropped (CSS object-position). */
  focus: string;
  days: "month" | "ruled" | "list" | "strip";
  radius: string;
  dark?: boolean;
  /** `google` is the part after `family=` in a Google Fonts address. */
  fonts: { display: string; body: string; weight: number; size: number; style?: string; stretch?: string; caps?: boolean; google: string };
  colors: Record<"page" | "onPage" | "card" | "ink" | "soft" | "main" | "onMain" | "wash" | "accent" | "onAccent" | "danger", string>;
}

/** The five files in public/art that start with this name. For drawings, use art("name", "svg"). */
const art = (id: string, type: "webp" | "svg" = "webp"): Required<Art> => ({
  scene: `${BASE_PATH}/art/${id}-scene.${type}`,
  icons: `${BASE_PATH}/art/${id}-icons.${type}`,
  pick: `${BASE_PATH}/art/${id}-pick.${type}`,
  booked: `${BASE_PATH}/art/${id}-booked.${type}`,
  favicon: `${BASE_PATH}/art/${id}-favicon.${type === "svg" ? "svg" : "png"}`,
});

export const themes = {
  lake: {
    name: "Still water", suits: "therapists, coaches", art: art("lake"), layout: "fade", focus: "50% 100%", days: "list", radius: "4px",
    fonts: { display: "Shippori Mincho", body: "Zen Kaku Gothic New", weight: 700, size: 1, google: "Shippori+Mincho:wght@700&family=Zen+Kaku+Gothic+New:wght@400;700" },
    colors: { page: "#17394f", onPage: "#f4f1e6", card: "#f8f6ee", ink: "#122b3d", soft: "#50636f", main: "#1d4a68", onMain: "#ffffff", wash: "#e1eaec", accent: "#c4431b", onAccent: "#ffffff", danger: "#9c2a12" },
  },
  clay: {
    name: "Show and tell", suits: "tutors, kids’ classes", art: art("clay"), layout: "full", focus: "50% 50%", days: "month", radius: "24px",
    fonts: { display: "Lilita One", body: "Nunito", weight: 400, size: 1.08, google: "Lilita+One&family=Nunito:wght@400;700;800" },
    colors: { page: "#ffcb14", onPage: "#1b1a4b", card: "#ffffff", ink: "#1b1a4b", soft: "#5a5782", main: "#1f49c9", onMain: "#ffffff", wash: "#e6f7ef", accent: "#d92a1b", onAccent: "#ffffff", danger: "#a3281b" },
  },
  bloom: {
    name: "Night garden", suits: "florists, stylists", art: art("bloom"), layout: "photo-left", focus: "50% 60%", days: "list", radius: "0px", dark: true,
    fonts: { display: "Bodoni Moda", body: "Jost", weight: 500, size: 1.12, style: "italic", google: "Bodoni+Moda:ital,opsz,wght@1,6..96,500&family=Jost:wght@400;500;600" },
    colors: { page: "#150a11", onPage: "#f7e6e4", card: "#23121c", ink: "#f9ebe8", soft: "#c8a7ad", main: "#eeb0ae", onMain: "#2a0f1a", wash: "#371c2b", accent: "#f0b7ad", onAccent: "#2a0f1a", danger: "#ff9d8f" },
  },
  slab: {
    name: "Plain concrete", suits: "architects, consultants", art: art("slab"), layout: "photo-right", focus: "50% 42%", days: "ruled", radius: "0px",
    fonts: { display: "Archivo", body: "Archivo", weight: 800, size: 0.92, stretch: "125%", google: "Archivo:wdth,wght@62..125,100..900" },
    colors: { page: "#eceae5", onPage: "#111111", card: "#ffffff", ink: "#111111", soft: "#5b5a56", main: "#0a4fa3", onMain: "#ffffff", wash: "#e4e2dc", accent: "#d21f14", onAccent: "#ffffff", danger: "#a81509" },
  },
  neon: {
    name: "Red room", suits: "musicians, venues", art: art("neon"), layout: "full-right", focus: "0% 50%", days: "strip", radius: "2px", dark: true,
    fonts: { display: "Anton", body: "Barlow", weight: 400, size: 1.2, caps: true, google: "Anton&family=Barlow:wght@400;500;600" },
    colors: { page: "#0c0405", onPage: "#fff1ea", card: "#140809", ink: "#fff1ea", soft: "#cfa39c", main: "#ff5a45", onMain: "#1a0403", wash: "#2c0d0c", accent: "#ff3b26", onAccent: "#1a0403", danger: "#ffb38a" },
  },
  wool: {
    name: "Folk stitch", suits: "makers, craft workshops", art: art("wool"), layout: "full", focus: "50% 50%", days: "month", radius: "14px", dark: true,
    fonts: { display: "Yeseva One", body: "Alegreya Sans", weight: 400, size: 1, google: "Yeseva+One&family=Alegreya+Sans:wght@400;500;700" },
    colors: { page: "#121a2c", onPage: "#f8ecd9", card: "#1b2540", ink: "#f8ecd9", soft: "#c6bfa9", main: "#f2b344", onMain: "#1b2540", wash: "#2a3757", accent: "#f0705a", onAccent: "#1a1020", danger: "#ff9a86" },
  },
  ridge: {
    name: "High trail", suits: "trainers, guides", art: art("ridge"), layout: "poster", focus: "20% 74%", days: "strip", radius: "8px",
    fonts: { display: "National Park", body: "National Park", weight: 800, size: 1, google: "National+Park:wght@400..800" },
    colors: { page: "#cbbff0", onPage: "#12301f", card: "#fffdf6", ink: "#12301f", soft: "#4f6355", main: "#1e5a39", onMain: "#ffffff", wash: "#eaf0c4", accent: "#f27a2a", onAccent: "#1d1204", danger: "#a3281b" },
  },
  chrome: {
    name: "Loud chrome", suits: "DJs, designers", art: art("chrome"), layout: "full-left", focus: "0% 0%", days: "strip", radius: "28px", dark: true,
    fonts: { display: "Unbounded", body: "Familjen Grotesk", weight: 800, size: 0.86, google: "Unbounded:wght@400..900&family=Familjen+Grotesk:wght@400..700" },
    colors: { page: "#c8f31d", onPage: "#170a26", card: "#170a26", ink: "#ffffff", soft: "#c9b4e4", main: "#ff8df4", onMain: "#170a26", wash: "#321a4d", accent: "#c8f31d", onAccent: "#170a26", danger: "#ffb0a0" },
  },
} satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;

export function themeStyle(t: Theme): Record<string, string> {
  const f = t.fonts;
  return {
    ...Object.fromEntries(Object.entries(t.colors).map(([k, v]) => [`--c-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, v])),
    "--f-display": `"${f.display}"`,
    "--f-weight": String(f.weight),
    "--f-style": f.style ?? "normal",
    "--f-stretch": f.stretch ?? "normal",
    "--f-case": f.caps ? "uppercase" : "none",
    "--f-size": String(f.size),
    "--f-body": `"${f.body}"`,
    "--r": t.radius,
    "--focus": t.focus,
    ...(t.art.icons && { "--icons": `url(${t.art.icons})` }),
    colorScheme: t.dark ? "dark" : "light",
  };
}

export const fontsUrl = (t: Theme) => `https://fonts.googleapis.com/css2?family=${t.fonts.google}&display=swap`;
