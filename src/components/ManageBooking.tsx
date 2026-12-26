"use client";

import Link from "next/link";
import { useState } from "react";
import type { PublicBooking, PublicPage } from "@/lib/bookings";
import { BookingDone, MeetingFacts } from "./BookingDone";
import { BookingFlow } from "./BookingFlow";
import { Card, Problem } from "./ui";

export function ManageBooking({ page, booking: initial, token }: { page: PublicPage; booking: PublicBooking; token: string }) {
  const [booking, setBooking] = useState(initial);
  const [view, setView] = useState<"summary" | "confirm-cancel" | "reschedule" | "moved">("summary");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/manage/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBooking(data.booking);
      setView("summary");
    } catch (err) {
      setError((err as Error).message || "Couldn't cancel. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (view === "reschedule") {
    return <BookingFlow page={page} reschedule={{ token, booking, onBack: () => setView("summary"), onDone: (b) => { setBooking(b); setView("moved"); } }} />;
  }
  if (view === "moved") return <BookingDone page={page} booking={booking} token={token} heading="Moved. See you then" />;

  return (
    <Card narrow>
      <h1 className="font-headline text-[calc(32px*var(--f-size))]">{booking.cancelled ? "Meeting cancelled" : `${page.title} with ${page.name}`}</h1>
      <p className="mt-3 text-soft">{booking.past && !booking.cancelled ? "This meeting has started or passed." : `Booked by ${booking.guestName}.`}</p>
      <MeetingFacts booking={booking} />
      <div className="mt-6 flex flex-wrap gap-3">
        {booking.cancelled || booking.past ? (
          <Link href="/" className="button">Book a new time</Link>
        ) : view === "confirm-cancel" ? (
          <>
            <p className="w-full font-semibold">Cancel this meeting? {page.name} will be told.</p>
            {error && <Problem>{error}</Problem>}
            <button type="button" onClick={cancel} disabled={busy} className="button">{busy ? "Cancelling…" : "Yes, cancel it"}</button>
            <button type="button" onClick={() => setView("summary")} disabled={busy} className="button-quiet">Keep it</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setView("reschedule")} className="button">Reschedule</button>
            <button type="button" onClick={() => setView("confirm-cancel")} className="button-quiet">Cancel meeting</button>
          </>
        )}
      </div>
    </Card>
  );
}
