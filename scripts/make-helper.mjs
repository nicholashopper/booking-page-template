// Fills in the Google helper from booking.config.ts and .env.local, ready to paste.
// Run with: npm run helper. The result can hold your phone number, so it stays out of git.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const read = (name) => process.env[name]?.trim() || "";
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const js = ts.transpileModule(readFileSync("booking.config.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { config } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const calendar = read("HOST_EMAIL").toLowerCase();
const site = read("NEXT_PUBLIC_SITE_URL").replace(/\/$/, "");
if (!calendar.includes("@")) stop("Fill in HOST_EMAIL in .env.local first: the Google address whose calendar takes the bookings.");
if (!/^https:\/\//.test(site)) stop("Fill in NEXT_PUBLIC_SITE_URL in .env.local first, for example https://sam-rivera.pages.dev. It goes into every invite, so it has to be the page's public address.");

if (!read("TURNSTILE_SECRET_KEY") !== !read("NEXT_PUBLIC_TURNSTILE_SITE_KEY")) stop("Turnstile needs both of its lines in .env.local, or neither.");

const settings = {
  site,
  calendar,
  alsoBusy: read("ALSO_BUSY").toLowerCase().split(",").map((s) => s.trim()).filter((s) => s && s !== calendar),
  name: config.name,
  meeting: config.meeting,
  timezone: config.timezone,
  weeklyHours: config.weeklyHours,
  limits: config.limits,
  ways: config.ways.filter((w) => (w === "phone" ? read("HOST_PHONE") : w === "inPerson" ? config.inPersonAddress : true)),
  phone: read("HOST_PHONE"),
  videoLink: read("VIDEO_LINK"),
  inPersonAddress: config.inPersonAddress,
  turnstileSecret: read("TURNSTILE_SECRET_KEY"),
};

const scope = (s) => `https://www.googleapis.com/auth/${s}`;
const manifest = {
  timeZone: config.timezone,
  runtimeVersion: "V8",
  exceptionLogging: "STACKDRIVER",
  // The least it can work with: read busy times, and write events. Not your email, files or contacts.
  oauthScopes: [scope("calendar.events"), scope("calendar.freebusy"), ...(settings.turnstileSecret ? [scope("script.external_request")] : [])],
  dependencies: { enabledAdvancedServices: [{ userSymbol: "Calendar", version: "v3", serviceId: "calendar" }] },
  webapp: { executeAs: "USER_DEPLOYING", access: "ANYONE_ANONYMOUS" },
};

const code = readFileSync("google-helper/Code.js", "utf8");
const slot = /^const SETTINGS = \{\};.*$/m;
if (!slot.test(code)) stop("google-helper/Code.js has lost its SETTINGS line. Get a fresh copy from the template.");
mkdirSync("google-helper/ready", { recursive: true });
writeFileSync("google-helper/ready/Code.gs", code.replace(slot, () => `const SETTINGS = ${JSON.stringify(settings, null, 2)};`), { mode: 0o600 });
writeFileSync("google-helper/ready/appsscript.json", `${JSON.stringify(manifest, null, 2)}\n`);
console.log("Ready to paste: google-helper/ready/Code.gs and google-helper/ready/appsscript.json. Steps are in docs/simple-hosting.md");
