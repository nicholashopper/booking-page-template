# Booking page template

People pick a time and it lands in your calendar. Your look, your web address, no database, and no code to write: Claude sets it up with you.

### [Pick your look and get your instructions →](https://claude.ai/artifact/DauVya4zWL7K9EFG5KCnb4)

![A booking page in yellow clay, with a day and time picked](docs/images/hero.webp)

## Start

**With Claude.** [Choose your options](https://claude.ai/artifact/DauVya4zWL7K9EFG5KCnb4), copy the instructions, and paste them into Claude Code.

**By hand.** Needs Node 20.9 or newer.

```bash
git clone https://github.com/nicholashopper/booking-page-template.git
cd booking-page-template
npm install
npm run dev
```

It opens on a pretend calendar at [localhost:3000](http://localhost:3000), so book whatever you like. Your name, hours, meeting length and look are all in [booking.config.ts](booking.config.ts).

## Eight looks

Each has its own layout, lettering, day picker and Midjourney art. [Make your own](docs/art.md) with any image tool.

| ![Yellow clay shapes around a white calendar card](docs/images/clay.webp) | ![A painted mountain trail above the calendar](docs/images/ridge.webp) |
|---|---|
| ![Dark roses beside the calendar](docs/images/bloom.webp) | ![Liquid chrome on lime green](docs/images/chrome.webp) |
| ![A concrete staircase against blue sky](docs/images/slab.webp) | ![Embroidered flowers around the calendar](docs/images/wool.webp) |
| ![A microphone on a red stage](docs/images/neon.webp) | ![A misty lake in woodblock print](docs/images/lake.webp) |

## What guests do

Pick a time, leave a name and email, get the invite. A private link lets them move or cancel.

![Three phone screens: pick a time, your details, you're booked](docs/images/phone.webp)

## What you can count on

- **No double bookings.** A time is held, checked again, then confirmed.
- **No false openings.** If your calendar can't be read, guests see an error, never a free slot.
- **No flood of bookings.** Limits per guest and per day, plus an optional bot check.
- **Nothing else to look after.** Your calendar is the only place bookings are stored.

## Works with

- **Google Calendar** is built in and tested on a live account: booking, moving, cancelling, and eight people wanting the same time.
- **Outlook, iCloud and others** need a connection built. [These notes](docs/calendars.md) tell Claude how.
- **Netlify, Vercel or your own server** can host it with any calendar.
- **Cloudflare Pages, GitHub Pages, Firebase or Surge** can too, with a Google calendar and no keys to look after. [Compare them](docs/hosting.md).

Next.js, TypeScript and Tailwind. Run `npm run check` before you send a change.

Stuck, or something broke? [Open an issue](https://github.com/nicholashopper/booking-page-template/issues/new/choose).

[MIT](LICENSE), art included. Designed by [Nicholas Hopper](https://nicholashopper.com).
