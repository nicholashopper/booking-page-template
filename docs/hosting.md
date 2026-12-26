# Putting it online

| | Free address | Cost | Good for | Watch out for |
|---|---|---|---|---|
| **Netlify** | `you.netlify.app` | $0, 300 credits a month | Most people | Each publish uses 15 credits. At zero, the site pauses until next month |
| **Vercel** | `you.vercel.app` | $0 personal, $20 a month for business | Personal pages | The free plan's terms allow personal or non-commercial use only |
| **Your own server** | your domain | A small server, often about $5 a month | People who like control | You install updates and fix outages |

Prices checked December 2026.

## Netlify or Vercel

1. Put this folder in a **private** GitHub repository.
2. In Netlify or Vercel, import the repository. The defaults are right.
3. Copy each line of `.env.local` into the host's environment variables page. Set `NEXT_PUBLIC_SITE_URL` to the public address and `CALENDAR_PROVIDER` to the real one.
4. Publish, then make a test booking.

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

## Cloudflare Workers

Possible, but not the easy route for this template. Next.js runs there through a beta tool, and the free plan allows 10 ms of processing per request. Choose it only if you already use Cloudflare.

## Know when it breaks

Point a free uptime monitor at `/api/health`. It turns red when your calendar sign-in expires.
