# Simple hosts

Cloudflare Pages, GitHub Pages, Firebase and Surge only hand out files. They can't talk to your calendar, so a short script in your own Google account does that part. It's free, it needs no Google Cloud project, and the host never holds a key.

New in December 2026: tested with a real Google calendar and the hosts' own local tools, not yet on a live site. If a step differs, [open an issue](https://github.com/nicholashopper/booking-page-template/issues).

**Google calendars only.** For any other calendar, use [Netlify, Vercel or your own server](hosting.md).

## 1. Pick your address

The address goes into every invite, so settle it first. Names are first come, first served. If `npx` asks to install something, say yes.

| Host | Address | Claim it |
|---|---|---|
| **Cloudflare Pages** | `sam-rivera.pages.dev` | `npx wrangler login`, then `npx wrangler pages project create sam-rivera --production-branch main`. It prints your address, which gets extra letters if the name was taken |
| **GitHub Pages** (not for a business) | `sam-rivera.github.io/book` | Make a **public** repository called `book`. Free accounts can't use Pages on a private one |
| **Firebase** | `sam-rivera.web.app` | `npx firebase-tools login`, then `npx firebase-tools projects:create sam-rivera`. If the name is taken, pick another. A new account may have to accept the terms at [console.firebase.google.com](https://console.firebase.google.com) first |
| **Surge** (not for a business) | `sam-rivera.surge.sh` | Nothing yet. You find out when you publish, so check the address is empty first |

In `.env.local`, fill in `NEXT_PUBLIC_SITE_URL` (the whole address, with `https://`) and `HOST_EMAIL`. Add `ALSO_BUSY`, `HOST_PHONE` and `VIDEO_LINK` if you use them. Leave `CALENDAR_PROVIDER` and the `GOOGLE_` lines as they are: this route doesn't use them.

## 2. Add the helper to your Google account

Run `npm run helper`. It writes two files to `google-helper/ready`, filled in with your settings.

1. Signed in to Google as `HOST_EMAIL`, open [script.google.com](https://script.google.com) and press **New project**. Name it "Booking helper".
2. Replace everything in `Code.gs` with your `Code.gs`.
3. Open **Project Settings** (the gear) and tick **Show "appsscript.json" manifest file in editor**. Back in the editor, replace everything in `appsscript.json` with yours. Save.
4. Press **Deploy → New deployment**. Next to "Select type", choose **Web app**. Check that it runs as **Me** and that **Anyone** has access, then press **Deploy**.
5. Allow access. With a Gmail address Google says it hasn't verified this app. That's expected, because the app is yours: choose **Advanced**, then **Go to Booking helper**. It asks to see when you're busy and to edit events, plus one more if you [keep bots out](hosting.md#keep-bots-out).
6. Copy the **Web app** address, which ends in `/exec`, into `NEXT_PUBLIC_HELPER_URL` in `.env.local`.

Open that address. It should say your helper works and can read your calendar. From now on, `npm run dev` shows your real calendar too. Empty that line to go back to the pretend one. On GitHub Pages, your computer's copy moves to `localhost:3000/book`.

"Anyone" means guests can ask for open times and book without a Google account. They never see what's on your calendar. If a work account doesn't offer "Anyone", its administrator has switched it off: use Netlify instead.

## 3. Publish

`npm run build` puts the finished page in `out`. Then:

**Cloudflare Pages**

```bash
npx wrangler pages deploy out --project-name sam-rivera --branch main
```

**GitHub Pages.** This sends only the finished page, not your project. The made-up email keeps yours off a public repository.

```bash
git -C out init -b gh-pages
git -C out add -A
git -C out -c user.name="Sam Rivera" -c user.email="sam-rivera@users.noreply.github.com" commit -m "Publish"
git -C out push -f https://github.com/sam-rivera/book.git gh-pages
```

If it asks for a password, you aren't signed in to GitHub on this computer. Install [GitHub's command line tool](https://cli.github.com), run `gh auth login`, and push again.

The first time, open the repository's **Settings → Pages**, choose **Deploy from a branch**, then `gh-pages` and `/ (root)`. It can take 10 minutes to appear.

**Firebase**

```bash
npx firebase-tools deploy --only hosting --project sam-rivera
```

**Surge.** It asks for an email and password the first time. Then run `npx surge verify`: an unconfirmed page goes offline after 90 minutes.

```bash
npx surge out sam-rivera.surge.sh
```

Netlify can do it this way too: `npx netlify-cli deploy --dir out --prod`.

## Change something later

A new look, tagline or headline: build and publish again.

Anything else in `booking.config.ts` or `.env.local` is in the helper too, so update that first, or invites and open times keep the old answers:

1. Run `npm run helper` and paste the new `Code.gs`.
2. Press **Deploy → Manage deployments**, the pencil, **New version**, **Deploy**. The address stays the same. Allow access if Google asks.
3. Build and publish, then make a test booking.

Switching **on** the [bot check](hosting.md#keep-bots-out) goes the other way round: publish the page first, or every booking is refused in between. That change also needs the new `appsscript.json` pasted in.

## Your own address

Add your domain in the host's settings and create the DNS record it shows you. For GitHub Pages, also put the domain on one line in a file called `public/CNAME`, or the next publish forgets it. Then update `NEXT_PUBLIC_SITE_URL`, and follow the steps above for a changed address.

## Know when it breaks

In [UptimeRobot](https://uptimerobot.com) (free, business use allowed), add a **keyword** monitor for your helper's address with `?do=health` on the end. Have it look for `"ok":true`. Google scripts answer "200 OK" even when something is wrong, so a plain check isn't enough.

## Limits

Google allows 30 visits at the same moment and 6 minutes per answer, far more than one person's page needs. GitHub Pages and Surge can't send this template's security headers. The page works the same without them, but other sites could show it inside a frame.

To switch it off, archive the deployment under **Manage deployments**. Meetings already booked stay in your calendar.
