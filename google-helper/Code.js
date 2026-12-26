/**
 * Your booking helper. It runs inside your own Google account, so no key ever leaves Google.
 *
 * It does two things for your booking page: says which times are open (never what is on your calendar),
 * and books, moves or cancels meetings made through the page.
 *
 * Don't edit it here. Change booking.config.ts, run `npm run helper`, and paste the new version.
 * Setup: docs/simple-hosting.md
 */
const SETTINGS = {}; // filled in by `npm run helper`

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const DURATION = SETTINGS.meeting.durationMinutes * MINUTE;
const BUFFER = SETTINGS.meeting.bufferMinutes * MINUTE;

/** Something the guest can understand and act on. Anything else is reported as "can't reach the calendar". */
class Refusal extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
const taken = () => new Refusal('Someone just took that time. Pick another.', 409);

// ---------- What the page can ask ----------

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.do === 'slots') return reply(() => slots(Date.parse(p.from), Date.parse(p.to)));
  if (p.do === 'health') return reply(checkHealth);
  // Someone opened the address by hand, most likely to see whether it works.
  try {
    checkHealth();
    return ContentService.createTextOutput('Your booking helper works and can read your calendar.');
  } catch (err) {
    console.error(err);
    return ContentService.createTextOutput('Your booking helper is running, but it can’t read a calendar. Check HOST_EMAIL and ALSO_BUSY, and that each calendar is shared with you.');
  }
}

function doPost(e) {
  return reply(() => {
    let body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (err) {
      throw new Refusal('Invalid request', 400);
    }
    if (e.parameter.do === 'bookings') return book(body);
    if (e.parameter.do === 'manage') return manage(body);
    throw new Refusal('Invalid request', 400);
  });
}

/** Google scripts always answer 200, so the real result goes inside. */
function reply(work) {
  let answer;
  try {
    answer = Object.assign({ status: 200 }, work());
  } catch (err) {
    if (!(err instanceof Refusal)) console.error(err);
    answer = err instanceof Refusal ? { status: err.status, error: err.message } : { status: 503, error: "The calendar can't be reached right now. Try again in a minute." };
  }
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Times ----------

const horizon = (now) => ({ start: now + SETTINGS.meeting.minNoticeMinutes * MINUTE, end: now + SETTINGS.meeting.windowDays * DAY });

/** Your time zone's distance from UTC at a moment. */
function offset(ms) {
  const z = Utilities.formatDate(new Date(ms), SETTINGS.timezone, 'Z'); // like -0500
  return (z[0] === '-' ? -1 : 1) * (Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5))) * MINUTE;
}

/** The moment your clock shows this time on this date. */
function at(date, hm) {
  const [h, m] = hm.split(':').map(Number);
  const asUtc = date + (h * 60 + m) * MINUTE;
  return asUtc - offset(asUtc - offset(asUtc));
}

/** Every start time your weekly hours allow in [from, to), before looking at the calendar. */
function offered(from, to) {
  const out = [];
  // Dates are kept as midnight UTC. Start a day early, so a range that begins late in your day still sees that day.
  let date = Date.parse(Utilities.formatDate(new Date(from - DAY), SETTINGS.timezone, 'yyyy-MM-dd') + 'T00:00:00Z');
  for (; date < to + DAY; date += DAY) {
    for (const w of SETTINGS.weeklyHours) {
      if (w.day !== new Date(date).getUTCDay()) continue;
      const end = at(date, w.end);
      for (let t = at(date, w.start); t + DURATION <= end; t += SETTINGS.meeting.slotStepMinutes * MINUTE) {
        if (t >= from && t < to) out.push(t);
      }
    }
  }
  return out.sort((a, b) => a - b);
}

const clashes = (times, start) => times.some((b) => b.start < start + DURATION + BUFFER && b.end > start - BUFFER);

function slots(from, to) {
  if (!(to > from) || to - from > 45 * DAY) throw new Refusal('Pass a from/to range of 45 days or less', 400);
  const span = horizon(Date.now());
  const lo = Math.max(from, span.start);
  const hi = Math.min(to, span.end);
  if (lo >= hi) return { slots: [], blocked: [] };
  const times = offered(lo, hi);
  const taken = browsingBusy();
  return { slots: times.filter((t) => !clashes(taken, t)), blocked: times.filter((t) => clashes(taken, t)) };
}

// ---------- Your calendar ----------

/** Busy time on every calendar that should block bookings. Stops if any one can't be read, so a problem never looks like a free day. */
function busy(from, to) {
  // Google refuses to answer for much more than 90 days at once.
  if (to - from > 60 * DAY) return busy(from, from + 60 * DAY).concat(busy(from + 60 * DAY, to));
  const ids = [SETTINGS.calendar].concat(SETTINGS.alsoBusy);
  const answer = Calendar.Freebusy.query({ timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), items: ids.map((id) => ({ id })) });
  const out = [];
  for (const id of ids) {
    const cal = answer.calendars[id];
    if (!cal || (cal.errors && cal.errors.length)) throw new Error(`Cannot read calendar ${id}: ${JSON.stringify(cal && cal.errors)}`);
    for (const b of cal.busy || []) out.push({ start: Date.parse(b.start), end: Date.parse(b.end) });
  }
  return out;
}

/** The same answer serves every visitor for 20 seconds. Only for looking: a booking always asks the calendar again. */
function browsingBusy() {
  const cache = CacheService.getScriptCache();
  const saved = cache.get('busy');
  if (saved) return JSON.parse(saved);
  const now = Date.now();
  const fresh = busy(now - DAY, horizon(now).end + DAY);
  const text = JSON.stringify(fresh);
  if (text.length < 90000) cache.put('busy', text, 20); // Google's limit is 100 KB
  return fresh;
}

/** Meetings made through this page that overlap [from, to). */
function pageBookings(from, to) {
  const out = [];
  let pageToken;
  do {
    const ask = { timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), singleEvents: true, maxResults: 250, privateExtendedProperty: 'bookingPage=booking' };
    if (pageToken) ask.pageToken = pageToken;
    const page = Calendar.Events.list(SETTINGS.calendar, ask);
    for (const e of page.items || []) if (e.status !== 'cancelled' && e.start.dateTime) out.push(toBooking(e));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return out;
}

function toBooking(e) {
  const p = (e.extendedProperties && e.extendedProperties.private) || {};
  return { id: e.id, start: Date.parse(e.start.dateTime), end: Date.parse(e.end.dateTime), guestName: p.guestName || '', guestEmail: p.guestEmail || '', guestTimezone: p.guestTimezone || 'UTC', way: p.way || 'video', videoUrl: e.hangoutLink };
}

/** What the browser may see. */
const shown = (b, cancelled) => ({
  start: b.start, end: b.end, guestName: b.guestName, guestEmail: b.guestEmail, guestTimezone: b.guestTimezone, way: b.way,
  videoUrl: cancelled || b.way !== 'video' ? undefined : b.videoUrl || SETTINGS.videoLink || undefined,
  cancelled: !!cancelled,
  past: b.start <= Date.now(),
});

// ---------- Booking, moving, cancelling ----------

/** One change at a time, so two people can never get the same time. */
function alone(work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25 * 1000)) throw new Refusal('Lots of people are booking right now. Try again in a moment.', 503);
  try {
    return work();
  } finally {
    CacheService.getScriptCache().remove('busy');
    lock.releaseLock();
  }
}

/** Check one time against the calendar as it is right now. `moving` is the meeting being moved, whose own time doesn't count. */
function assertOpen(start, moving) {
  const span = horizon(Date.now());
  if (!(start >= span.start && start < span.end) || !offered(start, start + 1).includes(start)) throw new Refusal("That time isn't offered.", 400);
  const from = start - BUFFER;
  const to = start + DURATION + BUFFER;
  const others = busy(from, to).filter((b) => !moving || b.start !== moving.start || b.end !== moving.end);
  // Busy times can lag a moment behind a booking that was just made, so look at the bookings themselves too.
  const mine = pageBookings(from, to).filter((b) => !moving || b.id !== moving.id);
  if (clashes(others.concat(mine), start)) throw taken();
}

const day = (ms) => Utilities.formatDate(new Date(ms), SETTINGS.timezone, 'yyyy-MM-dd');

function assertWithinLimits(email, start) {
  const now = Date.now();
  const upcoming = pageBookings(now, horizon(now).end + DAY);
  if (upcoming.filter((b) => b.guestEmail === email).length >= SETTINGS.limits.upcomingPerGuest) {
    throw new Refusal('You already have meetings booked. Use the link in your invite to change one.', 429);
  }
  if (upcoming.filter((b) => day(b.start) === day(start)).length >= SETTINGS.limits.perDay) throw new Refusal('That day is full. Pick another.', 409);
}

/** Never trust what a browser sends. */
function readGuest(body) {
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const g = { start: body.start, way: body.way, name: text(body.name), email: text(body.email).toLowerCase(), notes: text(body.notes), timezone: text(body.timezone) };
  if (text(body.website) || !isPerson(body.turnstileToken)) throw new Refusal("We couldn't confirm you're a person. Reload and try again.", 400);
  if (!Number.isInteger(g.start)) throw new Refusal('Invalid request', 400);
  if (!SETTINGS.ways.includes(g.way)) throw new Refusal('Pick another way to meet.', 400);
  if (!g.name) throw new Refusal('Name is required', 400);
  // Names go in the event title, so links and line breaks are refused.
  if (g.name.length > 80 || /https?:|www\.|[\r\n<>]/i.test(g.name)) throw new Refusal('Use just your name', 400);
  if (g.email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(g.email)) throw new Refusal('Enter a valid email', 400);
  if (g.notes.length > 800) throw new Refusal('That note is too long', 400);
  if (g.timezone.length > 64 || !/^[A-Za-z0-9_+-]+(\/[A-Za-z0-9_+-]+)*$/.test(g.timezone)) throw new Refusal('Unknown time zone', 400);
  return g;
}

/** Cloudflare Turnstile, when it is set up. */
function isPerson(token) {
  if (!SETTINGS.turnstileSecret) return true;
  return typeof token === 'string' && !!token && askCloudflare(token).success === true;
}

function askCloudflare(token) {
  const res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'post', payload: { secret: SETTINGS.turnstileSecret, response: token }, muteHttpExceptions: true });
  return JSON.parse(res.getContentText());
}

/** Calendars show event text as HTML, so guest text is escaped before it goes in. */
const plain = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function book(body) {
  const g = readGuest(body);
  return alone(() => {
    assertOpen(g.start);
    assertWithinLimits(g.email, g.start);
    const id = Utilities.getUuid().replace(/-/g, '');
    const token = `${id}.${sign(id)}`;
    const location = { video: SETTINGS.videoLink, phone: SETTINGS.phone && `Phone: ${SETTINGS.phone}`, inPerson: SETTINGS.inPersonAddress }[g.way];
    const event = {
      id,
      summary: `${SETTINGS.meeting.title}: ${g.name} and ${SETTINGS.name}`,
      description: [
        plain(SETTINGS.meeting.description),
        `Booked by ${plain(g.name)} (${plain(g.email)}).`,
        g.way === 'phone' ? `${plain(g.name)}, please call ${plain(SETTINGS.name)} at ${SETTINGS.phone}.` : '',
        g.notes ? `Topic:\n${plain(g.notes)}` : '',
        `Need to change it? Reschedule or cancel: ${SETTINGS.site}/manage/#${token}`,
      ].filter(Boolean).join('\n\n'),
      start: { dateTime: new Date(g.start).toISOString() },
      end: { dateTime: new Date(g.start + DURATION).toISOString() },
      attendees: [{ email: g.email, displayName: g.name }],
      extendedProperties: { private: { bookingPage: 'booking', guestName: g.name, guestEmail: g.email, guestTimezone: g.timezone, way: g.way } },
    };
    if (location) event.location = location;
    if (g.way === 'video' && !SETTINGS.videoLink) event.conferenceData = { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
    try {
      const made = Calendar.Events.insert(event, SETTINGS.calendar, { conferenceDataVersion: 1, sendUpdates: 'all' });
      return { status: 201, token, booking: shown(toBooking(made)) };
    } catch (err) {
      // If only the answer was lost, the guest already has the invite, so tell them it's off.
      try {
        Calendar.Events.remove(SETTINGS.calendar, id, { sendUpdates: 'all' });
      } catch (e) {
        console.error(e);
      }
      throw err;
    }
  });
}

/** Private links are "<event id>.<signature>". Whoever has one can change that one meeting. */
function sign(id) {
  const store = PropertiesService.getScriptProperties();
  let secret = store.getProperty('LINK_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid();
    store.setProperty('LINK_SECRET', secret); // only ever made inside alone(), so two can't be made at once
  }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(id, secret)).replace(/=+$/, '');
}

function find(token) {
  const missing = new Refusal("We couldn't find that meeting. It may have been cancelled.", 404);
  const [id, signature] = String(token).split('.');
  // No secret yet means no meeting was ever booked, so there is nothing to open.
  if (!id || !signature || !PropertiesService.getScriptProperties().getProperty('LINK_SECRET') || String(token) !== `${id}.${sign(id)}`) throw missing;
  let e;
  try {
    e = Calendar.Events.get(SETTINGS.calendar, id);
  } catch (err) {
    if (/not found|deleted|gone/i.test(err.message)) throw missing;
    throw err;
  }
  if (e.status === 'cancelled') throw missing;
  return toBooking(e);
}

function manage(body) {
  if (body.action === 'open') return { booking: shown(find(body.token)) };
  if (body.action !== 'cancel' && body.action !== 'reschedule') throw new Refusal('Invalid request', 400);
  return alone(() => {
    const b = find(body.token);
    if (b.start <= Date.now()) throw new Refusal('This meeting has already started or passed.', 410);
    if (body.action === 'cancel') {
      Calendar.Events.remove(SETTINGS.calendar, b.id, { sendUpdates: 'all' });
      return { booking: shown(b, true) };
    }
    if (!Number.isInteger(body.start)) throw new Refusal('Invalid request', 400);
    if (body.start === b.start) return { booking: shown(b) };
    assertOpen(body.start, b);
    const moved = Calendar.Events.patch({ start: { dateTime: new Date(body.start).toISOString() }, end: { dateTime: new Date(body.start + DURATION).toISOString() } }, SETTINGS.calendar, b.id, { sendUpdates: 'all' });
    return { booking: shown(toBooking(moved)) };
  });
}

function checkHealth() {
  busy(Date.now(), Date.now() + 60 * MINUTE);
  // A wrong key would turn every guest away, so notice it here first.
  if (SETTINGS.turnstileSecret && (askCloudflare('health-check')['error-codes'] || []).includes('invalid-input-secret')) throw new Error('TURNSTILE_SECRET_KEY is wrong');
  return { ok: true };
}
