// Creates .env.local from the example and fills in the link-signing secret. Never prints it.
// Run with: npm run setup
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env.local")) {
  console.log(".env.local already exists, so nothing was changed.");
} else {
  const text = readFileSync(".env.example", "utf8").replace(/^BOOKING_TOKEN_SECRET=$/m, `BOOKING_TOKEN_SECRET=${randomBytes(36).toString("base64url")}`);
  writeFileSync(".env.local", text, { mode: 0o600 });
  console.log("Created .env.local. Open it in a text editor to fill in the rest.");
}
