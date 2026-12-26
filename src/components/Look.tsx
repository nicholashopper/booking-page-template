"use client";

import { Calendar, Check, Clock, Globe, type LucideIcon, Mail, MapPin, Paintbrush, Phone, Video } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";
import { type IconName, iconNames, type Theme } from "@/themes/themes";

type Look = Pick<Theme, "art" | "days">;
const LookContext = createContext<Look | null>(null);

/** Hands the theme's art and day picker to the page, without sending the rest of the settings to the browser. */
export function LookProvider({ look, children }: { look: Look; children: ReactNode }) {
  return <LookContext value={look}>{children}</LookContext>;
}

export function useLook(): Look {
  const look = useContext(LookContext);
  if (!look) throw new Error("LookProvider is missing");
  return look;
}

const plain: Record<IconName, LucideIcon> = { calendar: Calendar, clock: Clock, globe: Globe, video: Video, phone: Phone, pin: MapPin, envelope: Mail, brush: Paintbrush, check: Check };

/** One icon from the theme's strip, or a plain line icon if the theme has none. Always beside words, so it is hidden from screen readers. */
export function Icon({ name, size = 40, className = "" }: { name: IconName; size?: number; className?: string }) {
  const { art } = useLook();
  if (!art.icons) {
    const Plain = plain[name];
    return <Plain size={Math.round(size * 0.55)} aria-hidden="true" className={`shrink-0 text-main ${className}`} />;
  }
  return <span aria-hidden="true" className={`icon ${className}`} style={{ width: size, height: size, backgroundPositionX: `${iconNames.indexOf(name) * 12.5}%` }} />;
}

export function Spot({ kind, className = "" }: { kind: "pick" | "booked"; className?: string }) {
  const src = useLook().art[kind];
  // eslint-disable-next-line @next/next/no-img-element -- ready-sized art, nothing to optimize
  return src ? <img src={src} alt="" className={`object-contain ${className}`} /> : null;
}
