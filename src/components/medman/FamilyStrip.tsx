import { Check, ChevronDown, ChevronRight, Clock } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { DoseStatus, FoodTiming } from "@/lib/medman/types";
import { cn } from "@/lib/utils";
import { DoseLogRow } from "./DoseLogRow";
import { PillBadge } from "./Pill";

type LogItem = { name: string; strength: string; time: string; status: DoseStatus };
type UpcomingItem = { name: string; strength: string; time: string; dose: string; food: FoodTiming };
type Person = {
  name: string;
  time: string;
  status: "Taken" | "Upcoming";
  today: LogItem[];
  upcoming: UpcomingItem[];
  yesterday: LogItem[];
};

/** Mock demo only: not connected to any data. */
const FAMILY: Person[] = [
  {
    name: "Mom",
    time: "8:00 AM",
    status: "Taken",
    today: [
      { name: "Thyronorm", strength: "50mcg", time: "6:30 AM", status: "taken" },
      { name: "Shelcal", strength: "500mg", time: "7:30 AM", status: "skipped" },
      { name: "Amlodipine", strength: "5mg", time: "8:00 AM", status: "taken" },
    ],
    upcoming: [
      { name: "Metformin", strength: "500mg", time: "1:30 PM", dose: "1 tab", food: "After Food" },
      { name: "Atorvastatin", strength: "10mg", time: "9:00 PM", dose: "1 tab", food: "After Food" },
      { name: "Thyronorm", strength: "50mcg", time: "Tomorrow, 6:30 AM", dose: "1 tab", food: "Before Food" },
    ],
    yesterday: [
      { name: "Thyronorm", strength: "50mcg", time: "6:30 AM", status: "taken" },
      { name: "Shelcal", strength: "500mg", time: "7:30 AM", status: "taken" },
      { name: "Amlodipine", strength: "5mg", time: "8:00 AM", status: "taken" },
      { name: "Metformin", strength: "500mg", time: "1:30 PM", status: "skipped" },
      { name: "Atorvastatin", strength: "10mg", time: "9:00 PM", status: "taken" },
    ],
  },
  {
    name: "Dad",
    time: "9:00 AM",
    status: "Upcoming",
    today: [
      { name: "Pantoprazole", strength: "40mg", time: "7:00 AM", status: "taken" },
      { name: "Glimepiride", strength: "1mg", time: "7:30 AM", status: "taken" },
    ],
    upcoming: [
      { name: "Telmisartan", strength: "40mg", time: "9:00 AM", dose: "1 tab", food: "After Food" },
      { name: "Glimepiride", strength: "1mg", time: "1:30 PM", dose: "1 tab", food: "Before Food" },
      { name: "Rosuvastatin", strength: "10mg", time: "9:30 PM", dose: "1 tab", food: "After Food" },
    ],
    yesterday: [
      { name: "Pantoprazole", strength: "40mg", time: "7:00 AM", status: "taken" },
      { name: "Glimepiride", strength: "1mg", time: "7:30 AM", status: "taken" },
      { name: "Telmisartan", strength: "40mg", time: "9:00 AM", status: "taken" },
      { name: "Glimepiride", strength: "1mg", time: "1:30 PM", status: "skipped" },
      { name: "Rosuvastatin", strength: "10mg", time: "9:30 PM", status: "taken" },
    ],
  },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card px-4 pt-3 pb-1" aria-label={title}>
      <h3 className="text-base font-bold">{title}</h3>
      <ul className="mt-1 divide-y">{children}</ul>
    </section>
  );
}

function FamilyCard({ person: p }: { person: Person }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex shrink-0 items-center gap-2.5 rounded-lg bg-secondary py-2 pr-2 pl-3 text-left"
          aria-label={`${p.name}: ${p.time} ${p.status}. View details`}
        >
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
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-xl sm:justify-start">
            {p.name} <PillBadge>(Demo)</PillBadge>
          </DialogTitle>
          <DialogDescription className="text-base">Sample data for this demo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Section title="Today's Status">
            {p.today.map((d) => (
              <DoseLogRow key={`${d.name}-${d.time}`} {...d} />
            ))}
          </Section>
          <Section title="Next 3 Upcoming Doses">
            {p.upcoming.map((d) => (
              <li key={`${d.name}-${d.time}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block text-base leading-tight font-bold">
                    {d.name} <span className="font-normal text-muted-foreground">{d.strength}</span>
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {d.time} · {d.dose}
                  </span>
                </span>
                <PillBadge tone="primary">{d.food}</PillBadge>
              </li>
            ))}
          </Section>
          <Section title="Yesterday's Log">
            {p.yesterday.map((d) => (
              <DoseLogRow key={`${d.name}-${d.time}`} {...d} />
            ))}
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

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
            <li key={p.name} className="shrink-0">
              <FamilyCard person={p} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
