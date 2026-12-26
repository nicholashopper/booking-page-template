# Putting it online

| | Example address | Cost | Calendars | Watch out for |
|---|---|---|---|---|
| **Netlify** | `sam-rivera.netlify.app` | $0, 300 credits a month | Any | Each publish uses 15 credits. At zero, the site pauses until next month |
| **Vercel** | `sam-rivera.vercel.app` | $0 personal, $20 a month for business | Any | The free plan's terms allow personal or non-commercial use only |
| **Cloudflare Pages** | `sam-rivera.pages.dev` | $0, visits unlimited | Google | Cloudflare steers new sites to its newer Workers, but still supports Pages. Its terms don't limit business use |
| **GitHub Pages** | `sam-rivera.github.io/book` | $0 | Google | Not allowed for running an online business. Needs a public repository |
| **Firebase** | `sam-rivera.web.app` | $0 | Google | Made for developers, so its website is busy. Business use is fine |
| **Surge** | `sam-rivera.surge.sh` | $0 | Google | Its terms call these addresses "for the purpose of testing, learning, and developing", so not for a business |
| **Your own server** | `meet.sam-rivera.com` | Often about $5 a month | Any | You install updates and fix outages |

Prices and rules checked December 2026.

The four marked "Google" use a small script in your Google account in place of a Google Cloud project: [simple hosts](simple-hosting.md). The rest are below.

## Netlify or Vercel

1. Put this folder in a **private** GitHub repository. With [GitHub's command line tool](https://cli.github.com): `gh auth login`, then `gh repo create booking-page --private --source . --push`.
2. In Netlify or Vercel, import the repository. The defaults are right.
3. Copy each line of `.env.local` into the host's environment variables page. Set `NEXT_PUBLIC_SITE_URL` to the public address and `CALENDAR_PROVIDER` to the real one.
4. Publish, then open `/api/health` on your address. It names any setting that's missing. Then make a test booking.

After that, every push to GitHub publishes itself.

Keep preview copies away from your real calendar: give the keys to **production** only.

## Your own address

Buy a domain (roughly $10 to $15 a year), add it in the host's domain settings, and create the DNS record it shows you. `meet.yourname.com` works well. Then update `NEXT_PUBLIC_SITE_URL` and publish again.

## Your own server

Needs a Linux server with Docker, ports 80 and 443 open, and a domain pointing at it. Add `SITE_DOMAIN=meet.example.com` to `.env.local`, then:

```bash
docker compose --env-file .env.local -f deploy/compose.yml up -d --build
```

Caddy gets the https certificate. You are now the one who updates it: turn on automatic system updates, and rebuild when Next.js has a security release.

## Keep bots out

Optional, free, and worth it once strangers can find your page.

1. In [Cloudflare](https://dash.cloudflare.com), open **Turnstile** and press **Add widget**. Enter your page's address and `localhost` as hostnames, and keep **Managed**.
2. Copy the site key and the secret key into the two `TURNSTILE` lines of `.env.local`, and into the host's settings if it has them. Fill in both or neither: with only one, nobody can book.
3. Publish again and make a test booking. On a simple host, then [update the helper](simple-hosting.md#change-something-later). Google asks for one more permission, "connect to an external service", so the helper can check with Cloudflare.

## Know when it breaks

Point a free uptime monitor at `/api/health`. [UptimeRobot](https://uptimerobot.com)'s free plan allows business use. It turns red when your calendar sign-in expires or a setting is missing. Simple hosts [do this differently](simple-hosting.md#know-when-it-breaks).
