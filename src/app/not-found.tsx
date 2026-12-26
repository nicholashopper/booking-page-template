import Link from "next/link";
import { Card } from "@/components/ui";

export default function NotFound() {
  return (
    <Card narrow>
      <h1 className="font-headline text-[calc(32px*var(--f-size))]">Nothing here</h1>
      <p className="mt-3 text-soft">That address doesn&apos;t match a page.</p>
      <Link href="/" className="button mt-6">Book a time</Link>
    </Card>
  );
}
