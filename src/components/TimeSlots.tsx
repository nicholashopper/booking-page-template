"use client";

import { ArrowRight } from "lucide-react";
import { Spot } from "./Look";

interface Props {
  slots: number[];
  /** Times inside the host's hours that are already taken. Shown greyed out, not bookable. */
  blocked: number[];
  timezone: string;
  hour12: boolean;
  dayLabel: string | null;
  pending: number | null;
  /** Slot to mark as the meeting's current time while rescheduling. */
  currentStart?: number;
  durationMinutes: number;
  onPick: (start: number) => void;
  onConfirm: (start: number) => void;
}

/**
 * Open times set like a timetable: one ruled row per departure, tabular numerals, the chosen row
 * splitting into time + "Next" (the Calendly two-step, so a stray tap never books).
 */
export function TimeSlots({
  slots,
  blocked,
  timezone,
  hour12,
  dayLabel,
  pending,
  currentStart,
  durationMinutes,
  onPick,
  onConfirm,
}: Props) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12,
  });
  const hourOf = (ms: number) =>
    Number(new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "numeric", hourCycle: "h23" }).format(ms));

  if (!dayLabel) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-2 py-10 lg:py-0">
        <Spot kind="pick" className="mb-3 h-52 w-full" />
        <p className="font-headline text-[calc(22px*var(--f-size))] text-ink">Pick a day</p>
        <p className="mt-1 text-soft">The open times show up here.</p>
      </div>
    );
  }

  const taken = new Set(blocked);
  const all = [...slots, ...blocked].sort((a, b) => a - b);
  const groups = [
    { label: "Morning", items: all.filter((s) => hourOf(s) < 12) },
    { label: "Afternoon", items: all.filter((s) => hourOf(s) >= 12 && hourOf(s) < 17) },
    { label: "Evening", items: all.filter((s) => hourOf(s) >= 17) },
  ].filter((g) => g.items.length);

  return (
    <div className="rise">
      <h3 className="font-semibold text-ink text-[15px] mb-4">{dayLabel}</h3>
      {slots.length === 0 && <p className="text-sm text-soft">That day just filled up. Try another.</p>}
      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.label} aria-label={g.label}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm text-soft">{g.label}</span>
              <span className="h-px flex-1 bg-ink/15" />
            </div>
            <ul className="space-y-1.5">
              {g.items.map((s) => {
                const isPending = s === pending;
                const isCurrent = s === currentStart;
                const time = fmt.format(s);
                if (taken.has(s)) {
                  // Focusable so keyboard and screen reader users get the same "Unavailable" as hover.
                  return (
                    <li key={s} className="flex">
                      <button
                        type="button"
                        aria-disabled="true"
                        title="Unavailable"
                        aria-label={`${time}, ${isCurrent ? "your current time" : "unavailable"}`}
                        className="group flex-1 min-w-0 h-11 px-3.5 rounded-md border-[1.5px] border-ink/10 bg-ink/[0.03] text-soft/80 flex items-center gap-3 cursor-not-allowed"
                      >
                        <span className="tabular text-[15px] font-medium">
                          {time}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex-1 border-b border-dotted border-current opacity-30 translate-y-1"
                        />
                        <span className="text-[13px] group-hover:hidden group-focus-visible:hidden">
                          {isCurrent ? "Now" : `${durationMinutes} min`}
                        </span>
                        <span className="hidden items-center gap-1.5 text-[13px] text-soft group-hover:inline-flex group-focus-visible:inline-flex">
                          Unavailable
                        </span>
                      </button>
                    </li>
                  );
                }
                return (
                  <li key={s} className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPick(s)}
                      aria-pressed={isPending}
                      aria-label={`${time}, ${durationMinutes} minutes${isCurrent ? ", your current time" : ""}`}
                      className={[
                        "group flex-1 min-w-0 h-11 px-3.5 rounded-md border-[1.5px] flex items-center gap-3 transition-[background-color,color,border-color,flex-grow] duration-200",
                        isPending
                          ? "bg-main border-main text-on-main"
                          : "border-main/35 bg-card text-main hover:border-main hover:bg-wash",
                      ].join(" ")}
                    >
                      <span className="tabular text-[15px] font-medium">{time}</span>
                      {!isPending && (
                        <span
                          aria-hidden="true"
                          className="flex-1 border-b border-dotted border-current opacity-30 translate-y-1"
                        />
                      )}
                      {!isPending && (
                        <span className="text-[13px] opacity-70">
                          {isCurrent ? "Now" : `${durationMinutes} min`}
                        </span>
                      )}
                    </button>
                    {isPending && (
                      <button
                        type="button"
                        onClick={() => onConfirm(s)}
                        autoFocus
                        className="rise flex-1 h-11 rounded-md bg-accent hover:bg-accent text-on-accent font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-[background-color,transform,box-shadow]"
                      >
                        Next
                        <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
