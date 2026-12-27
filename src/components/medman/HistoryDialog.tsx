import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatTime, recentHistoryDays } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import { DoseLogRow } from "./DoseLogRow";

function dateLabel(key: string): string {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function HistoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data } = useMedStore();
  const days = data ? recentHistoryDays(data) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Dose History</DialogTitle>
          <DialogDescription className="text-base">Today &amp; past 2 days — what you took or skipped.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {days.map((day) => (
            <section key={day.date} className="rounded-xl border bg-card p-4" aria-label={day.label}>
              <header className="space-y-0.5">
                <h3 className="flex flex-wrap items-baseline gap-x-2 text-base font-bold leading-snug">
                  <span className="text-foreground">{day.label}</span>
                  <span className="text-sm font-normal text-muted-foreground">{dateLabel(day.date)}</span>
                </h3>
                <p className="whitespace-nowrap text-sm font-bold text-muted-foreground">
                  {day.taken} taken · {day.skipped} skipped
                </p>
              </header>

              <div className="ml-1.5 mt-2.5 border-l-2 border-border/70 pl-3">
                {day.entries.length ? (
                  <ul className="divide-y divide-border/60">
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
                  <p className="py-1.5 text-sm text-muted-foreground">
                    {day.label === "Today" ? "No doses logged yet today." : "No doses recorded."}
                  </p>
                )}
              </div>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
