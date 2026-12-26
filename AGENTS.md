# Booking page template

Notes for coding agents. The person you are helping is probably not a developer.

## Working with them

- Plain English, one step at a time. Say what you're about to do and why, then do it. Do the technical work yourself.
- If Node.js 20.9 or newer, or Git, is missing, help them install it first. Then start a fresh git history: a clone still points at the template.
- Start by showing it working on the pretend calendar (`npm install`, `npm run setup`, `npm run dev`). Personalise next, connect the real calendar after that, publish last.
- Ask only for what you need now. First: name, what they do, meeting length, weekly hours, time zone, theme.
- **Never ask for a password, key or token in chat, and never print one.** Tell them which line of `.env.local` to fill in, or which box on the host's settings page.
- `.env.local` is hidden in Finder and Explorer, so open it for them: `open -e .env.local` on a Mac, `notepad .env.local` on Windows.
- Ask before anything that creates an account, costs money, or puts something online.
- The person does sign-ins, "Allow" screens and payments themselves. Tell them what they will see first.

## Rules that keep it safe

- The calendar is the only datastore. Don't add a database.
- Fail closed: if any calendar can't be read, throw. Never show a time as open because of an error.
- Always `hold` → check → `confirm`. Never email a guest before the time is certain.
- The browser never retries a failed load by itself.
- Anything a guest types is untrusted: escape it in invites, and keep the limits in `booking.config.ts`.
- Private values (emails, phone, keys) live in `.env.local`, never in `booking.config.ts` or git.
- Time off, holidays and "no bookings in August" need no code: they add an all-day event marked **Busy** to their calendar. Google marks all-day events Free unless told otherwise.
- Icons come from the theme's art through `<Icon>`, never emoji or a second icon set.
- The booking rules exist twice: `src/lib/bookings.ts` and `google-helper/Code.js`. Change both. `google-helper/helper.test.ts` compares their open times.
- Keep the form to name, email and one optional question unless they ask for more.
- When you hand someone a file to paste, copy it to their clipboard for them (`pbcopy` on a Mac, `clip` on Windows).
- Run `npm run check` before every publish, and `npm audit --omit=dev` monthly. Update Next.js promptly: it gets security fixes often.

## Map

| Path | Purpose |
|---|---|
| `booking.config.ts` | Everything public and personal |
| `src/themes/themes.ts` | The eight looks: colours, fonts, layout, day picker, art |
| `src/app/globals.css` | One page composition per `layout` |
| `src/components/Look.tsx` | `Icon` and `Spot`: how the art gets onto the page |
| `src/lib/availability.ts` | Weekly hours + busy time → open times |
| `src/lib/bookings.ts` | Booking rules |
| `src/lib/calendar/` | One file per calendar service; `types.ts` is the contract |
| `src/app/api/` | `slots`, `bookings`, `manage`, `health`. Needs a server |
| `google-helper/Code.js` | The same rules for hosts without a server. Runs in the owner's Google account |
| `src/lib/api.ts` | How the page reaches either one |

Guides: `docs/calendars.md`, `docs/hosting.md`, `docs/simple-hosting.md`, `docs/art.md`.

## Before calling it done

Make a real booking from a different email address, move it, cancel it, and confirm each change shows up in both calendars.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
