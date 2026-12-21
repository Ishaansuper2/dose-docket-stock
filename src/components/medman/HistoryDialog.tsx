import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatTime, historyDays } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import { DoseLogRow } from "./DoseLogRow";

function dateLabel(key: string): string {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function HistoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data } = useMedStore();
  const days = data ? historyDays(data) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Dose History (Past 3 Days)</DialogTitle>
          <DialogDescription className="text-base">What you took or skipped.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {days.map((day) => (
            <section key={day.date} className="rounded-xl border bg-card px-4 pt-3 pb-1" aria-label={day.label}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="text-base font-bold">
                  {day.label} <span className="font-normal text-muted-foreground">{dateLabel(day.date)}</span>
                </h3>
                <p className="text-sm font-bold text-muted-foreground">
                  {day.taken} taken · {day.skipped} skipped
                </p>
              </div>
              {day.entries.length ? (
                <ul className="mt-1 divide-y">
                  {day.entries.map((e) => (
                    <DoseLogRow
                      key={e.key}
                      name={e.name}
                      strength={e.strength}
                      time={formatTime(e.time)}
                      status={e.status}
                    />
                  ))}
                </ul>
              ) : (
                <p className="py-2.5 text-base text-muted-foreground">No doses recorded.</p>
              )}
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
