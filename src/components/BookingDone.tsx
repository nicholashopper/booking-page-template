import type { ReactNode } from "react";
import type { PublicBooking, PublicPage } from "@/lib/bookings";
import type { Way } from "@/lib/calendar/types";
import type { IconName } from "@/themes/themes";
import { Spot } from "./Look";
import { Card, Facts } from "./ui";

export const wayNames: Record<Way, [string, IconName]> = {
  video: ["Video call", "video"],
  phone: ["Phone call", "phone"],
  inPerson: ["In person", "pin"],
};

export function where(b: PublicBooking) {
  if (b.way === "phone") return "Phone call. The number is in your invite.";
  if (b.way === "inPerson") return "In person. The address is in your invite.";
  return b.videoUrl ? <a href={b.videoUrl} className="font-medium text-main underline">Join the video call</a> : "Video call. The link is in your invite.";
}

export function MeetingFacts({ booking: b }: { booking: PublicBooking }) {
  return (
    <Facts
      rows={[
        ["calendar", "When", <>{b.when.time}<br />{b.when.date}</>],
        ["globe", "Time zone", b.when.zone],
        ...(b.cancelled ? [] : [[wayNames[b.way][1], "Where", where(b)] as [IconName, string, ReactNode]]),
      ]}
    />
  );
}

export function BookingDone({ page, booking, token, heading = "You're booked" }: { page: PublicPage; booking: PublicBooking; token: string; heading?: string }) {
  return (
    <Card narrow>
      <div role="status" className="rise">
        <Spot kind="booked" className="mx-auto mb-5 h-56 w-full" />
        <h1 className="font-headline text-[calc(40px*var(--f-size))]">{heading}</h1>
        <p className="mt-3 text-soft">{page.title} with {page.name}. The invite is on its way to {booking.guestEmail}.</p>
        <MeetingFacts booking={booking} />
        <p className="mt-6">
          Plans changed? <a href={`/manage/${token}`} className="font-semibold text-main underline">Reschedule or cancel</a>. The same link is in your invite.
        </p>
      </div>
    </Card>
  );
}
