"use client";

import { TZDate } from "@date-fns/tz";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicBooking, PublicPage } from "@/lib/bookings";
import { dayKey, formatRange, zoneLabel } from "@/lib/format";
import { BookingDone, wayNames } from "./BookingDone";
import { DetailsForm } from "./DetailsForm";
import { DayPicker, type MonthRef } from "./DayPicker";
import { Icon } from "./Look";
import { TimeSlots } from "./TimeSlots";
import { TimezoneSelect } from "./TimezoneSelect";
import { Card, Pane, Problem } from "./ui";

type MonthState = { status: "loading" } | { status: "ok"; slots: number[]; blocked: number[] } | { status: "error"; message: string };

interface Props {
  page: PublicPage;
  /** Set when moving a meeting from its manage link. */
  reschedule?: { token: string; booking: PublicBooking; onDone: (b: PublicBooking) => void; onBack: () => void };
}

const addMonths = (m: MonthRef, n: number): MonthRef => {
  const d = new Date(Date.UTC(m.year, m.month + n, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
};

export function BookingFlow({ page, reschedule }: Props) {
  const [now] = useState(() => Date.now());
  const [tz, setTz] = useState(reschedule?.booking.guestTimezone ?? page.timezone);
  const [hour12, setHour12] = useState(true);
  const [ready, setReady] = useState(false);

  // The visitor's own time zone and clock style are only known in the browser.
  useEffect(() => {
    const own = Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions();
    if (!reschedule && own.timeZone) setTz(own.timeZone);
    setHour12(own.hour12 ?? true);
    setReady(true);
  }, [reschedule]);

  const firstMonth = useMemo<MonthRef>(() => {
    const d = new TZDate(now, tz);
    return { year: d.getFullYear(), month: d.getMonth() };
  }, [now, tz]);
  const monthsOpen = useMemo(() => {
    const end = new TZDate(now + page.windowDays * 86_400_000, tz);
    return (end.getFullYear() - firstMonth.year) * 12 + end.getMonth() - firstMonth.month;
  }, [now, tz, page.windowDays, firstMonth]);

  const [offset, setOffset] = useState(0);
  const month = useMemo(() => addMonths(firstMonth, offset), [firstMonth, offset]);
  const [months, setMonths] = useState<Record<string, MonthState>>({});
  const asked = useRef(new Set<string>());
  const skippedAhead = useRef(false);
  const key = `${tz}|${month.year}-${month.month}`;

  /**
   * Ask for each month once. A failure is shown with a "Try again" button and never retried on its own:
   * automatic retries from every open tab would hammer a calendar that is already struggling.
   */
  const load = useCallback(async () => {
    asked.current.add(key);
    setMonths((s) => ({ ...s, [key]: { status: "loading" } }));
    const from = new TZDate(month.year, month.month, 1, 0, 0, tz).toISOString();
    const to = new TZDate(month.year, month.month + 1, 1, 0, 0, tz).toISOString();
    try {
      const res = await fetch(`/api/slots?${new URLSearchParams({ from, to })}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMonths((s) => ({ ...s, [key]: { status: "ok", slots: data.slots, blocked: data.blocked } }));
      // Near the end of a month there may be nothing left, so open on the next one. Once only.
      if (offset === 0 && monthsOpen > 0 && !data.slots.length && !skippedAhead.current) setOffset(1);
      skippedAhead.current = true;
    } catch (err) {
      setMonths((s) => ({ ...s, [key]: { status: "error", message: (err as Error).message || "Couldn't load times." } }));
    }
  }, [key, month, tz, offset, monthsOpen]);

  useEffect(() => {
    if (ready && !asked.current.has(key)) void load();
  }, [ready, key, load]);

  const state = months[key];
  const open = useMemo(() => byDay(state?.status === "ok" ? state.slots : [], tz), [state, tz]);
  const blocked = useMemo(() => byDay(state?.status === "ok" ? state.blocked : [], tz), [state, tz]);
  const empty = state?.status === "ok" && open.size === 0;

  const [day, setDay] = useState<string | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState<{ booking: PublicBooking; token: string } | null>(null);
  const timesRef = useRef<HTMLDivElement>(null);

  function clearDay() {
    setDay(null);
    setPending(null);
  }
  function slotTaken(message: string) {
    setChosen(null);
    setPending(null);
    setNotice(message);
    void load();
  }

  if (done) return <BookingDone page={page} booking={done.booking} token={done.token} />;

  const when = chosen ? formatRange(chosen, chosen + page.durationMinutes * 60_000, tz) : null;
  const about = (
    <Pane className="border-b border-ink/15 @2xl:col-span-2 @4xl:col-span-1 @4xl:border-r @4xl:border-b-0">
      {(chosen || reschedule) && (
        <button type="button" onClick={() => (chosen ? setChosen(null) : reschedule?.onBack())} className="mb-5 -ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 font-semibold text-main hover:bg-wash">
          <ArrowLeft size={18} aria-hidden="true" /> Back
        </button>
      )}
      <p className="font-semibold">{page.name}</p>
      <p className="text-soft">{page.tagline}</p>
      <h1 className="font-headline mt-4 text-[calc(36px*var(--f-size))]">{reschedule ? "Pick a new time" : page.title}</h1>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 @4xl:flex-col">
        <li className="flex items-center gap-3"><Icon name="clock" size={56} />{page.durationMinutes} minutes</li>
        {!when && !reschedule && page.ways.map((w) => <li key={w} className="flex items-center gap-3"><Icon name={wayNames[w][1]} size={56} />{wayNames[w][0]}</li>)}
        {when && <li className="flex items-center gap-3 font-semibold"><Icon name="calendar" size={56} /><span>{when.time}<br />{when.date}</span></li>}
        {when && <li className="flex items-center gap-3"><Icon name="globe" size={56} />{when.zone}</li>}
      </ul>
      {!when && <p className="mt-5 max-w-[36ch]">{page.description}</p>}
      {reschedule && <p className="mt-5 text-soft">Now: {reschedule.booking.when.time}, {reschedule.booking.when.date}.</p>}
    </Pane>
  );

  if (chosen) {
    return (
      <Card>
        <div className="grid @4xl:grid-cols-[300px_1fr]">
          {about}
          <Pane>
            {reschedule ? (
              <ConfirmMove token={reschedule.token} start={chosen} onDone={reschedule.onDone} onTaken={slotTaken} />
            ) : (
              <DetailsForm page={page} start={chosen} timezone={tz} onBooked={(booking, token) => setDone({ booking, token })} onTaken={slotTaken} />
            )}
          </Pane>
        </div>
      </Card>
    );
  }

  const dayLabel = day && new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(Date.parse(`${day}T12:00:00Z`));

  return (
    <Card>
      <div className="grid @2xl:grid-cols-[1fr_270px] @4xl:grid-cols-[290px_1fr_280px]">
        {about}
        <Pane className="border-b border-ink/15 @2xl:border-r @2xl:border-b-0">
          <DayPicker
            month={month}
            timezone={tz}
            todayKey={dayKey(now, tz)}
            openDays={new Map([...open].map(([k, times]) => [k, times.length]))}
            selectedDay={day}
            loading={!state || state.status === "loading"}
            canGoBack={offset > 0}
            canGoForward={offset < monthsOpen}
            onMonth={(d) => { setOffset((o) => o + d); clearDay(); }}
            onSelect={(k) => {
              setDay(k);
              setPending(null);
              setNotice(null);
              // On a narrow screen the times are below the fold, so bring them up.
              requestAnimationFrame(() => {
                const pane = timesRef.current;
                if (pane && pane.getBoundingClientRect().top > window.innerHeight * 0.6) pane.scrollIntoView({ block: "start" });
              });
            }}
          />
          {state?.status === "error" && (
            <div className="mt-5 space-y-3">
              <Problem>{state.message}</Problem>
              <button type="button" onClick={() => void load()} className="button-quiet">Try again</button>
            </div>
          )}
          {empty && (
            <p className="mt-5 text-soft">
              Nothing open this month.{" "}
              {offset < monthsOpen && <button type="button" onClick={() => setOffset((o) => o + 1)} className="font-semibold text-main underline">See next month</button>}
            </p>
          )}
          <TimezoneSelect value={tz} onChange={(z) => { setTz(z); setOffset(0); clearDay(); }} hour12={hour12} onHour12={setHour12} />
          {ready && tz !== page.timezone && <p className="mt-2 text-sm text-soft">{page.name} is on {zoneLabel(page.timezone)}.</p>}
        </Pane>
        <Pane ref={timesRef} className={`scroll-mt-4 @2xl:max-h-[620px] @2xl:overflow-y-auto @2xl:p-6 ${day || notice ? "" : "hidden @2xl:block"}`}>
          {notice && <div className="mb-4"><Problem>{notice}</Problem></div>}
          <TimeSlots
            slots={(day && open.get(day)) || []}
            blocked={(day && blocked.get(day)) || []}
            timezone={tz}
            hour12={hour12}
            dayLabel={dayLabel}
            pending={pending}
            currentStart={reschedule?.booking.start}
            durationMinutes={page.durationMinutes}
            onPick={(s) => setPending((p) => (p === s ? null : s))}
            onConfirm={setChosen}
          />
        </Pane>
      </div>
    </Card>
  );
}

function byDay(starts: number[], tz: string) {
  const map = new Map<string, number[]>();
  for (const s of starts) {
    const k = dayKey(s, tz);
    map.set(k, [...(map.get(k) ?? []), s]);
  }
  return map;
}

function ConfirmMove({ token, start, onDone, onTaken }: { token: string; start: number; onDone: (b: PublicBooking) => void; onTaken: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function move() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/manage/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reschedule", start }),
      });
      const data = await res.json();
      if (res.status === 409) return onTaken(data.error);
      if (!res.ok) throw new Error(data.error);
      onDone(data.booking);
    } catch (err) {
      setError((err as Error).message || "Couldn't move the meeting.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md space-y-5">
      <h2 className="font-headline text-2xl">Move your meeting?</h2>
      <p className="text-soft">Everyone on the invite gets the new time.</p>
      {error && <Problem>{error}</Problem>}
      <button type="button" onClick={move} disabled={busy} className="button">{busy ? "Moving…" : "Confirm new time"}</button>
    </div>
  );
}
