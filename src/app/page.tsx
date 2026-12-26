import { BookingFlow } from "@/components/BookingFlow";
import { publicPage } from "@/lib/bookings";

// Which ways to meet are on offer depends on private settings, so read them on each visit.
export const dynamic = "force-dynamic";

export default function Home() {
  return <BookingFlow page={publicPage()} />;
}
