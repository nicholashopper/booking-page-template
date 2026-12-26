# Connecting a calendar

Each service is one file in `src/lib/calendar` that implements `CalendarClient` from `types.ts`. Google is written. For the others, these notes are the starting point for Claude. Check them against the service's current documentation, since sign-in rules change.

Whatever the service, the finished file must: throw when any calendar can't be read, follow every page of results, time out after about 8 seconds, and email the guest only in `confirm`, `move` and `cancel`.

## Google (Gmail or Google Workspace)

Hosting on Cloudflare Pages, GitHub Pages, Firebase or Surge? Skip this and follow [simple hosts](simple-hosting.md). It needs none of these steps.

1. At [console.cloud.google.com](https://console.cloud.google.com), create a project and enable the **Google Calendar API**.
2. Set up the sign-in screen (Google Auth Platform → Audience). Pick one:
   - **Personal mode**, if you see it: only you use the app. No review, and the sign-in doesn't expire after a week. It can't be changed later.
   - **Internal**, for a Google Workspace account.
   - **External**: press **Publish app** *before* connecting. While it says "Testing", the sign-in stops working after 7 days.
3. Create an OAuth client of type **Desktop app**. Put its ID and secret in `.env.local`, plus your address as `HOST_EMAIL`.
4. Run `npm run connect-google`, open the link, and allow access. With External you'll see "Google hasn't verified this app". That's expected, because the app is yours.
5. Set `CALENDAR_PROVIDER=google`.

Second calendar (say, a personal one): in that calendar's sharing settings, share free/busy with `HOST_EMAIL`, then list it in `ALSO_BUSY`.

Google doesn't email you about events on your own calendar. Turn on "New events" notifications in Calendar settings if you want that.

## Outlook and Microsoft 365

- Microsoft's [own steps](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) ask for an Azure account first. It's free but may want a card, so say so before starting.
- Register an app at [entra.microsoft.com](https://entra.microsoft.com). Outlook.com accounts need "personal Microsoft accounts" allowed. At work, an administrator may have to approve it.
- Delegated permissions: `Calendars.ReadWrite`, `offline_access`.
- Microsoft allows four requests at once per mailbox. Queue the rest.
- Busy time: `GET /me/calendar/calendarView`, ignoring events shown as free and cancelled ones. Don't use `getSchedule`: it doesn't support personal accounts.
- Hold: `POST /me/events` with no attendees. Confirm: `PATCH` in the attendee, which sends the invite. Tag events with an `extension` or `singleValueExtendedProperties` so `appEvents` can find them.
- Microsoft picks the event id, so `hold` must return the id for the manage link. Change the contract to allow that.
- Video: `isOnlineMeeting` with `teamsForBusiness` is for work accounts. Personal accounts should use `VIDEO_LINK`.
- **Sign-ins renew themselves.** Microsoft returns a new refresh token with each use, and old ones run out (typically 90 days). Save the newest one somewhere that survives a restart: Netlify Blobs on Netlify, a Docker volume on your own server. Vercel has nowhere built in, so plan to reconnect there. For a work account, an administrator can instead allow application permissions limited to one mailbox, which avoids this.

## iCloud

- No sign-in button. Create an **app-specific password** at [account.apple.com](https://account.apple.com) (needs two-factor authentication). Changing the Apple password cancels it.
- Speaks CalDAV at `https://caldav.icloud.com`. The `tsdav` package handles the connection.
- Repeating events must be expanded into single dates before checking for clashes. Use a library such as `ical.js`; don't write this by hand.
- Don't assume iCloud will email the guest. Send the invite yourself as an `.ics` attachment through an email service, and test it with a non-Apple address.
- Video: use `VIDEO_LINK`.

## Fastmail, Nextcloud and other CalDAV calendars

Same as iCloud, with the service's own CalDAV address and an app password.

## Only a read-only link (Proton and similar)

A private `.ics` link can block busy times but can't take bookings, and it can lag behind by hours. Use it for a second calendar only, and take the bookings on a free Google or Outlook calendar.
