"use client";

import { useMemo, useSyncExternalStore } from "react";
import { zoneLabel } from "@/lib/format";
import { Icon } from "./Look";

interface Props {
  value: string;
  onChange: (tz: string) => void;
  hour12: boolean;
  onHour12: (v: boolean) => void;
}

const LOADED_AT = Date.now();
const noopSubscribe = () => () => {};

function allZones(current: string): string[] {
  const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return list.includes(current) ? list : [current, ...list];
}

export function TimezoneSelect({ value, onChange, hour12, onHour12 }: Props) {
  // Zone names come from the runtime's ICU data, which differs between Node and browsers,
  // so the full list is built only after mount.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const zones = useMemo(() => {
    const label = (z: string) => (mounted ? `${z.replace(/_/g, " ")} · ${zoneLabel(z, LOADED_AT)}` : z.replace(/_/g, " "));
    return (mounted ? allZones(value) : [value]).map((z) => ({ z, label: label(z) }));
  }, [value, mounted]);

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <label className="flex items-center gap-2 min-w-0 flex-1">
        <Icon name="globe" />
        <span className="sr-only">Time zone</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 w-full max-w-[300px] truncate bg-transparent text-base text-ink py-2 pr-1 border-b border-ink/25 hover:border-main focus:border-main outline-none cursor-pointer"
        >
          {zones.map(({ z, label }) => (
            <option key={z} value={z}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="Clock format" className="flex rounded-(--day-r) bg-wash p-0.5 text-sm">
        {[
          { v: true, label: "am/pm" },
          { v: false, label: "24h" },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={hour12 === o.v}
            onClick={() => onHour12(o.v)}
            className={`min-h-10 px-3 rounded-(--day-r) transition-colors ${hour12 === o.v ? "bg-main text-on-main" : "text-main hover:text-main"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
