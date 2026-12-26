"use client";

import { TZDate } from "@date-fns/tz";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { useLook } from "./Look";

export interface MonthRef {
  year: number;
  month: number; // 0-11
}

interface Props {
  month: MonthRef;
  timezone: string;
  todayKey: string;
  /** Day keys ("YYYY-MM-DD") with at least one open slot, and how many. */
  openDays: Map<string, number>;
  selectedDay: string | null;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onMonth: (delta: number) => void;
  onSelect: (dayKey: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Pick a day in the theme's own way: a month grid, a ruled grid, a list of open days, or a strip of dates. */
export function DayPicker({
  month,
  timezone,
  todayKey,
  openDays,
  selectedDay,
  loading,
  canGoBack,
  canGoForward,
  onMonth,
  onSelect,
}: Props) {
  const { days } = useLook();
  const ruled = days === "ruled";
  const gridRef = useRef<HTMLDivElement>(null);
  const first = new TZDate(month.year, month.month, 1, 12, 0, timezone);
  const leading = first.getDay();
  const daysInMonth = new TZDate(month.year, month.month + 1, 0, 12, 0, timezone).getDate();
  const label = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: timezone }).format(first);

  const cells: (string | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month.year}-${pad(month.month + 1)}-${pad(i + 1)}`),
  ];

  // Arrow keys move between open days: ←/→ by day, ↑/↓ by week.
  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step || !gridRef.current) return;
    const buttons = [...gridRef.current.querySelectorAll<HTMLButtonElement>("button[data-day]")];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const day = Number(buttons[i].dataset.idx) + step;
    const target = buttons
      .filter((b) => !b.disabled)
      .sort((a, b) => Math.abs(Number(a.dataset.idx) - day) - Math.abs(Number(b.dataset.idx) - day))
      .find((b) => (step > 0 ? Number(b.dataset.idx) >= day : Number(b.dataset.idx) <= day));
    target?.focus();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-semibold text-[17px] text-ink" aria-live="polite">
            {label}
          </h2>
          {loading && <span className="text-sm text-soft">Checking…</span>}
        </div>
        <div className="flex gap-1">
          <NavButton label="Previous month" disabled={!canGoBack} onClick={() => onMonth(-1)}>
            <ChevronLeft size={18} strokeWidth={2} />
          </NavButton>
          <NavButton label="Next month" disabled={!canGoForward} onClick={() => onMonth(1)}>
            <ChevronRight size={18} strokeWidth={2} />
          </NavButton>
        </div>
      </div>

      {(days === "list" || days === "strip") && <OpenDays kind={days} label={label} openDays={openDays} selectedDay={selectedDay} loading={loading} onSelect={onSelect} />}
      {(days === "month" || ruled) && <>
      <div className={`grid grid-cols-7 ${ruled ? "border-t border-l border-ink" : "gap-1 mb-1"}`} aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <div key={d} className={`text-center text-[13px] text-soft py-1 ${ruled ? "border-r border-b border-ink" : ""}`}>
            {d}
          </div>
        ))}
      </div>

      <div
        ref={gridRef}
        role="group"
        aria-label={`Days in ${label}`}
        aria-busy={loading}
        onKeyDown={onKeyDown}
        className={`grid grid-cols-7 transition-opacity duration-200 ${ruled ? "border-l border-ink" : "gap-1"} ${loading ? "opacity-50" : ""}`}
      >
        {cells.map((key, idx) => {
          if (!key) return <div key={`b${idx}`} className={ruled ? "border-r border-b border-ink" : ""} />;
          const dayNum = Number(key.slice(8));
          const open = openDays.has(key);
          const selected = key === selectedDay;
          const isToday = key === todayKey;
          const dateLabel = new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            timeZone: "UTC",
          }).format(Date.parse(`${key}T12:00:00Z`));
          return (
            <button
              key={key}
              type="button"
              data-day={key}
              data-idx={idx}
              disabled={!open}
              aria-pressed={selected}
              aria-label={`${dateLabel}${open ? ", times available" : ", unavailable"}`}
              onClick={() => onSelect(key)}
              className={[
                "relative w-full mx-auto tabular text-[15px] transition-colors duration-150",
                ruled ? "h-12 border-r border-b border-ink" : "aspect-square max-h-12 rounded-(--day-r)",
                "flex items-center justify-center",
                selected
                  ? "bg-main text-on-main font-semibold"
                  : open
                    ? "bg-wash text-main font-semibold hover:bg-main hover:text-on-main"
                    : "text-soft/70 cursor-default",
              ].join(" ")}
            >
              {dayNum}
              {isToday && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-[18%] h-1 w-1 rounded-full ${selected ? "bg-card" : "bg-accent"}`}
                />
              )}
            </button>
          );
        })}
      </div>
      </>}
    </div>
  );
}

/** Only the days that can be booked. Reads more easily than a grid when few days are open. */
function OpenDays({ kind, label, openDays, selectedDay, loading, onSelect }: { kind: "list" | "strip"; label: string } & Pick<Props, "openDays" | "selectedDay" | "loading" | "onSelect">) {
  const part = (key: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" }).format(Date.parse(`${key}T12:00:00Z`));
  return (
    <div role="group" aria-label={`Open days in ${label}`} aria-busy={loading} className={`transition-opacity duration-200 ${loading ? "opacity-50" : ""} ${kind === "list" ? "max-h-[400px] overflow-y-auto pr-1" : "grid grid-cols-4 gap-2 sm:grid-cols-5"}`}>
      {[...openDays].sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) => {
        const selected = key === selectedDay;
        const times = `${count} ${count === 1 ? "time" : "times"}`;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            aria-label={`${part(key, { weekday: "long", month: "long", day: "numeric" })}, ${times}`}
            onClick={() => onSelect(key)}
            className={`${selected ? "bg-main text-on-main" : kind === "list" ? "hover:bg-wash" : "bg-wash hover:bg-main hover:text-on-main"} transition-colors duration-150 ${kind === "list" ? "flex min-h-12 w-full items-center justify-between gap-3 border-b border-ink/15 px-3 text-left" : "rounded-md px-1 py-2 text-center text-sm leading-tight"}`}
          >
            {kind === "list" ? (
              <><span className="font-medium">{part(key, { weekday: "long", day: "numeric" })}</span><span className={`text-sm ${selected ? "" : "text-soft"}`}>{times}</span></>
            ) : (
              <>{part(key, { weekday: "short" })}<span className="font-headline block text-[calc(26px*var(--f-size))]">{part(key, { day: "numeric" })}</span></>
            )}
          </button>
        );
      })}
    </div>
  );
}

function NavButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="h-11 w-11 rounded-(--day-r) flex items-center justify-center text-main bg-wash hover:bg-main hover:text-on-main disabled:bg-transparent disabled:text-soft/40 transition-colors duration-150"
    >
      {children}
    </button>
  );
}
