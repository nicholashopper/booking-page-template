"use client";

import { useCallback, useState } from "react";
import type { PublicBooking, PublicPage } from "@/lib/bookings";
import type { Way } from "@/lib/calendar/types";
import { wayNames } from "./BookingDone";
import { Icon } from "./Look";
import { SITE_KEY, Turnstile } from "./Turnstile";
import { Problem } from "./ui";

const NOTES_MAX = 800;

interface Props {
  page: PublicPage;
  start: number;
  timezone: string;
  onBooked: (b: PublicBooking, token: string) => void;
  onTaken: (message: string) => void;
}

export function DetailsForm({ page, start, timezone, onBooked, onTaken }: Props) {
  const wayHelp: Record<Way, string> = {
    video: "The link comes with your invite.",
    phone: `You call ${page.name}. The number is in your invite.`,
    inPerson: "The address is in your invite.",
  };
  const [way, setWay] = useState<Way>(page.ways[0] ?? "video");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [human, setHuman] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [errors, setErrors] = useState<{ name?: string; email?: string; form?: string }>({});
  const [sending, setSending] = useState(false);
  const onToken = useCallback((t: string | null) => setHuman(t), []);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e: typeof errors = {};
    if (!name.trim()) e.name = "Add your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Add an email address so the invite reaches you.";
    if (!e.name && !e.email && SITE_KEY && !human) e.form = "Finish the quick check below first.";
    setErrors(e);
    if (e.name || e.email) document.getElementById(e.name ? "f-name" : "f-email")?.focus();
    if (Object.keys(e).length) return;

    setSending(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start, way, name, email, notes, timezone, website, turnstileToken: human ?? undefined }),
      });
      const data = await res.json();
      if (res.status === 409) return onTaken(data.error);
      if (!res.ok) throw new Error(data.error);
      onBooked(data.booking, data.token);
    } catch (err) {
      setResetKey((k) => k + 1);
      setErrors({ form: (err as Error).message || "Couldn't book that. Try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-5">
      <h2 className="font-headline text-[calc(26px*var(--f-size))]">Your details</h2>
      {page.ways.length > 1 && (
        <fieldset>
          <legend className="mb-2 font-semibold">How should we meet?</legend>
          <div className="space-y-2">
            {page.ways.map((w) => (
              <label key={w} className={`flex cursor-pointer items-center gap-3 rounded-md border-2 p-3 ${way === w ? "border-main bg-wash" : "border-ink/25 hover:border-main/60"}`}>
                <input type="radio" name="way" value={w} checked={way === w} onChange={() => setWay(w)} className="h-5 w-5 shrink-0 accent-main" />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{wayNames[w][0]}</span><span className="block text-sm text-soft">{wayHelp[w]}</span></span>
                <Icon name={wayNames[w][1]} size={52} />
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Field id="f-name" label="Name" error={errors.name}>
        <input id="f-name" name="name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby="f-name-note" className="field" />
      </Field>
      <Field id="f-email" label="Email" error={errors.email}>
        <input id="f-email" name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby="f-email-note" className="field" />
      </Field>
      <Field id="f-notes" label="What should we cover?" hint={notes.length > NOTES_MAX - 100 ? `${NOTES_MAX - notes.length} characters left` : "Optional"}>
        <textarea id="f-notes" name="notes" rows={3} maxLength={NOTES_MAX} value={notes} onChange={(e) => setNotes(e.target.value)} aria-describedby="f-notes-note" className="field py-2.5" />
      </Field>
      {/* Hidden from people; bots that fill in every field give themselves away here. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      <Turnstile onToken={onToken} resetKey={resetKey} />
      {errors.form && <Problem>{errors.form}</Problem>}
      <button type="submit" disabled={sending} className="button w-full sm:w-auto">{sending ? "Booking…" : "Book it"}</button>
    </form>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      <p id={`${id}-note`} className={`mt-1 text-sm ${error ? "text-danger" : "text-soft"}`}>{error ?? hint}</p>
    </div>
  );
}
