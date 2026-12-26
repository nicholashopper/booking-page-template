"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { openMeeting } from "@/lib/api";
import type { PublicBooking, PublicPage } from "@/lib/bookings";
import { ManageBooking } from "./ManageBooking";
import { Card } from "./ui";

const onHashChange = (tell: () => void) => {
  window.addEventListener("hashchange", tell);
  return () => window.removeEventListener("hashchange", tell);
};

/** Opens the meeting a private link points to: /manage#<token>. */
export function OpenMeeting({ page }: { page: PublicPage }) {
  const token = useSyncExternalStore(onHashChange, () => window.location.hash.slice(1), () => null);
  const [found, setFound] = useState<{ token: string; booking?: PublicBooking; error?: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    let current = true;
    openMeeting(token).then(
      (booking) => current && setFound({ token, booking }),
      (err: Error) => current && setFound({ token, error: err.message }),
    );
    return () => void (current = false);
  }, [token]);

  const result = token === "" ? { error: "Part of the link is missing. Use the one in your invite." } : found?.token === token ? found : null;
  if (token && result && "booking" in result && result.booking) return <ManageBooking key={token} page={page} booking={result.booking} token={token} />;
  return (
    <Card narrow>
      <div role="status">
        <h1 className="font-headline text-3xl">{result ? "We can't open that meeting" : "Opening your meeting…"}</h1>
        {result && <p className="mt-3 text-soft">{result.error}</p>}
      </div>
      {result && <Link href="/" className="button mt-6">Book a new time</Link>}
    </Card>
  );
}
