import type { ReactNode, Ref } from "react";
import type { IconName } from "@/themes/themes";
import { Icon } from "./Look";

export function Card({ narrow, children }: { narrow?: boolean; children: ReactNode }) {
  return (
    <div className={`card @container w-full overflow-hidden rounded-lg bg-card text-ink ${narrow ? "card-narrow p-7 pb-3 sm:p-10 sm:pb-4" : ""}`}>
      {children}
      <Credit className={narrow ? "mt-8" : "border-t border-ink/15 px-6 py-1 sm:px-8"} />
    </div>
  );
}

function Credit({ className }: { className: string }) {
  const link = "inline-flex min-h-11 items-center hover:text-ink hover:underline";
  return (
    <footer className={`flex flex-wrap justify-between gap-x-3 text-xs text-soft sm:text-[13px] ${className}`}>
      <a href="https://nicholashopper.com" target="_blank" rel="noopener nofollow" className={link}>Designed by nicholashopper.com</a>
      <a href="https://claude.ai/artifact/DauVya4zWL7K9EFG5KCnb4" target="_blank" rel="noopener nofollow" className={link}>Make your own<span className="max-sm:hidden">&nbsp;booking page</span></a>
    </footer>
  );
}

export function Pane({ className = "", children, ref }: { className?: string; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  return <div ref={ref} className={`min-w-0 p-6 sm:p-8 ${className}`}>{children}</div>;
}

export function Problem({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-md border-2 border-danger/50 p-3 text-danger">{children}</p>;
}

export function Facts({ rows }: { rows: [IconName, string, ReactNode][] }) {
  return (
    <dl className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
      {rows.map(([icon, label, value]) => (
        <div key={label} className="grid grid-cols-[48px_1fr] items-center gap-x-4 py-3">
          <Icon name={icon} size={48} />
          <div className="min-w-0">
            <dt className="text-sm text-soft">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
