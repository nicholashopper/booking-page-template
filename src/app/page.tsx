import { connection } from "next/server";
import { BookingFlow } from "@/components/BookingFlow";
import { publicPage } from "@/lib/bookings";
import { HELPER_URL } from "@/lib/site";

export default async function Home() {
  // Which ways to meet are on offer depends on private settings, so a server reads them on each visit.
  if (!HELPER_URL) await connection();
  return <BookingFlow page={publicPage()} />;
}
