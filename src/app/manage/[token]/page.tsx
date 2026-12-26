import type { Metadata } from "next";
import Link from "next/link";
import { ManageBooking } from "@/components/ManageBooking";
import { Card } from "@/components/ui";
import { BookingError, loadManaged, publicBooking, publicPage } from "@/lib/bookings";

export const metadata: Metadata = { title: "Your meeting", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function load(token: string) {
  try {
    return { booking: publicBooking(await loadManaged(token)) };
  } catch (err) {
    if (err instanceof BookingError) return { error: err.message };
    console.error("Manage page failed to load:", err);
    return { error: "The calendar can't be reached right now. Try again in a minute." };
  }
}

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await load(token);
  if ("booking" in result && result.booking) return <ManageBooking page={publicPage()} booking={result.booking} token={token} />;
  return (
    <Card narrow>
      <h1 className="font-headline text-3xl">We can&apos;t open that meeting</h1>
      <p className="mt-3 text-soft">{result.error}</p>
      <Link href="/" className="button mt-6">Book a new time</Link>
    </Card>
  );
}
