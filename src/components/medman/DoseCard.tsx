import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { daysLeft, formatQty, formatTime, stockLevel, type TodayDose } from "@/lib/medman/calc";
import type { DoseStatus } from "@/lib/medman/types";
import { PillBadge } from "./Pill";
import { RestockDialog } from "./RestockDialog";

export function DoseCard({
  dose,
  status,
  onTake,
  onSkip,
  onUndo,
}: {
  dose: TodayDose;
  status: DoseStatus | undefined;
  onTake: () => void;
  onSkip: () => void;
  onUndo: () => void;
}) {
  const { medicine: m, time } = dose;
  const low = stockLevel(daysLeft(m)) === "danger";
  const out = m.stock <= 0;

  return (
    <article className="rounded-xl border bg-card p-4 shadow-xs" data-testid={`dose-${dose.key}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-lg leading-tight font-bold">
          {m.name} <span className="font-normal text-muted-foreground">{m.strength}</span>
        </h3>
        <span className="shrink-0 text-base font-bold">{formatTime(time)}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <PillBadge tone="primary">{m.food}</PillBadge>
        <span className="text-base">{formatQty(m.doseQty, m.unit)}</span>
        {out ? (
          <RestockDialog medicine={m}>
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-full bg-destructive px-3 py-1 text-sm font-bold whitespace-nowrap text-destructive-foreground"
            >
              Out of Stock — Restock
            </button>
          </RestockDialog>
        ) : (
          <PillBadge tone={low ? "danger" : "neutral"}>{formatQty(m.stock, m.unit)} left</PillBadge>
        )}
      </div>

      {status ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <p
            className={
              status === "taken"
                ? "flex h-12 items-center justify-center gap-2 rounded-lg bg-accent text-base font-bold text-accent-foreground"
                : "flex h-12 items-center justify-center gap-2 rounded-lg bg-secondary text-base font-bold text-muted-foreground"
            }
          >
            {status === "taken" ? "Taken" : "Skipped"}
            {status === "taken" ? <Check className="size-5" aria-hidden /> : <X className="size-5" aria-hidden />}
          </p>
          <Button variant="outline" className="h-12 bg-card text-base font-bold" onClick={onUndo}>
            Undo
          </Button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button className="h-12 text-base font-bold" disabled={out} onClick={onTake}>
            Take
          </Button>
          <Button variant="outline" className="h-12 bg-card text-base font-bold" onClick={onSkip}>
            Skip
          </Button>
        </div>
      )}
    </article>
  );
}
