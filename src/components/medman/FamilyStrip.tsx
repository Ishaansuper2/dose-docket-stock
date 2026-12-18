import { Check, ChevronDown, Clock } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const FAMILY = [
  { name: "Mom", time: "8:00 AM", status: "Taken" },
  { name: "Dad", time: "9:00 AM", status: "Upcoming" },
] as const;

/** Mock demo only: not connected to any data. */
export function FamilyStrip() {
  const [open, setOpen] = useState(true);

  return (
    <section className="rounded-xl border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-12 w-full items-center justify-between px-4 text-base font-bold"
      >
        Family (Demo)
        <ChevronDown className={cn("size-5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="scrollbar-none flex gap-3 overflow-x-auto px-4 pb-4">
          {FAMILY.map((p) => (
            <li key={p.name} className="flex shrink-0 items-center gap-2.5 rounded-lg bg-secondary px-3 py-2">
              <span className="flex size-10 items-center justify-center rounded-full bg-accent text-base font-bold text-accent-foreground">
                {p.name.charAt(0)}
              </span>
              <span className="text-sm leading-tight">
                <span className="block font-bold">{p.name}</span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  {p.time} {p.status}
                  {p.status === "Taken" ? (
                    <Check className="size-4 text-success" aria-hidden />
                  ) : (
                    <Clock className="size-4 text-warning" aria-hidden />
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
