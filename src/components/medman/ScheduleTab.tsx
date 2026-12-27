import { Loader2, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { courseLabel, formatQty, formatTime } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import { MedicineFormDialog } from "./MedicineFormDialog";
import { PillBadge } from "./Pill";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-base">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-bold">{value}</dd>
    </div>
  );
}

export function ScheduleTab() {
  const { data, isCloud, syncLoading, syncError } = useMedStore();
  const routines = data ? data.medicines.filter((m) => m.category === "active") : [];

  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <h1 className="text-3xl leading-tight font-bold">My Routines</h1>
        <MedicineFormDialog defaultCategory="active">
          <Button className="h-12 w-full text-base font-bold [&_svg]:size-5">
            <Plus /> Add Medicine
          </Button>
        </MedicineFormDialog>
      </header>

      {isCloud && syncError && (
        <p role="alert" className="break-words rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {syncError}
        </p>
      )}

      {isCloud && syncLoading && !data ? (
        <section className="flex items-center justify-center gap-2 rounded-xl border bg-card p-8 text-base text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
          <span>Loading your routines...</span>
        </section>
      ) : data && routines.length === 0 ? (
        <section className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          No scheduled routines yet. Tap <strong>Add Medicine</strong> above to create one.
        </section>
      ) : (
        <div className="space-y-3">
          {routines.map((m) => (
            <article key={m.id} className="rounded-xl border bg-card p-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 text-lg leading-tight font-bold">
                  {m.name} <span className="font-normal text-muted-foreground">{m.strength}</span>
                </h2>
                <PillBadge tone={m.status === "active" ? "primary" : "warning"}>
                  {m.status === "active" ? "Active" : "Paused"}
                </PillBadge>
              </div>
              <dl className="mt-3 space-y-2">
                <Row label="Dosage" value={formatQty(m.doseQty, m.unit)} />
                <Row label="Times" value={m.times.map(formatTime).join(", ")} />
                <Row label="Food" value={m.food} />
                <Row label="Course" value={courseLabel(m.course)} />
              </dl>
              <div className="mt-4 grid">
                <MedicineFormDialog medicine={m} defaultCategory="active">
                  <Button variant="outline" className="h-12 bg-card text-base font-bold [&_svg]:size-5">
                    <Pencil /> Edit
                  </Button>
                </MedicineFormDialog>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
