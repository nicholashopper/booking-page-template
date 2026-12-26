// Signs in to Google once and saves the sign-in to .env.local. Never prints it.
// Run with: npm run connect-google
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { OAuth2Client } from "google-auth-library";

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret, HOST_EMAIL: login_hint } = process.env;
if (!clientId || !clientSecret) {
  console.error("Fill in GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local first. See docs/calendars.md");
  process.exit(1);
}

const PORT = 53682;
const redirectUri = `http://127.0.0.1:${PORT}`;
const state = randomBytes(16).toString("hex");
const client = new OAuth2Client({ clientId, clientSecret, redirectUri });
const url = client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  state,
  login_hint,
  scope: ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.freebusy"],
});

createServer(async (req, res) => {
  const q = new URL(req.url, redirectUri).searchParams;
  if (q.get("state") !== state || !q.get("code")) return res.writeHead(400).end("Nothing to do here. Use the link in your terminal.");
  try {
    const { tokens } = await client.getToken(q.get("code"));
    if (!tokens.refresh_token) throw new Error("Google did not return a long-lived sign-in");
    const env = readFileSync(".env.local", "utf8").replace(/^GOOGLE_REFRESH_TOKEN=.*\n?/m, "").trimEnd();
    writeFileSync(".env.local", `${env}\nGOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`, { mode: 0o600 });
    res.end("Connected. You can close this tab.");
    console.log("Connected. Now set CALENDAR_PROVIDER=google in .env.local");
    process.exit(0);
  } catch (err) {
    res.writeHead(500).end("That didn't work. Check the terminal.");
    console.error("Failed:", err.message);
    process.exit(1);
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Open this link and choose the account whose calendar takes the bookings:\n\n${url}\n`));
