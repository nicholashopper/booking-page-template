// Creates .env.local from the example and fills in the link-signing secret. Never prints it.
// Runs by itself the first time you use npm run dev. By hand: npm run setup
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env.local")) {
  if (process.env.npm_lifecycle_event !== "predev") console.log(".env.local already exists, so nothing was changed.");
} else {
  const text = readFileSync(".env.example", "utf8").replace(/^BOOKING_TOKEN_SECRET=$/m, `BOOKING_TOKEN_SECRET=${randomBytes(36).toString("base64url")}`);
  writeFileSync(".env.local", text, { mode: 0o600 });
  console.log("Created .env.local. It starts on a pretend calendar. Fill in the rest when you connect a real one.");
}
