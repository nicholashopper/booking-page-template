import type { Metadata } from "next";
import { connection } from "next/server";
import { OpenMeeting } from "@/components/OpenMeeting";
import { publicPage } from "@/lib/bookings";
import { HELPER_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Your meeting", robots: { index: false, follow: false } };

export default async function ManagePage() {
  if (!HELPER_URL) await connection();
  return <OpenMeeting page={publicPage()} />;
}
