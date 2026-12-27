import { Loader2, Pill, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { slotOf, TIME_SLOTS, todayKey, todaysDoses } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import { DoseCard } from "./DoseCard";
import { HomeFamilyCard } from "./HomeFamilyCard";
import { HomeMenu } from "./HomeMenu";
import { MedicineFormDialog } from "./MedicineFormDialog";

export function HomeTab() {
  const { data, isCloud, syncLoading, syncError, refreshSync, takeDose, skipDose, undoDose } = useMedStore();
  const [familyOpen, setFamilyOpen] = useState(false);

  const now = new Date();
  const doses = data ? todaysDoses(data.medicines) : [];
  const log = data ? (data.doseLog[todayKey(now)] ?? {}) : {};
  const taken = doses.filter((d) => log[d.key] === "taken").length;
  const percent = doses.length ? Math.round((taken / doses.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight font-bold">Today's Meds</h1>
          <p className="mt-1 text-base text-muted-foreground">
            {now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <HomeMenu familyOpen={familyOpen} onFamilyOpenChange={setFamilyOpen} />
      </header>

      {isCloud && syncError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <p className="min-w-0 break-words">{syncError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 bg-card text-xs font-bold text-foreground"
            onClick={() => void refreshSync()}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Retry
          </Button>
        </div>
      )}

      {isCloud && syncLoading && !data ? (
        <section className="flex items-center justify-center gap-2 rounded-xl border bg-card p-8 text-base text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" aria-hidden />
          <span>Loading your medicines...</span>
        </section>
      ) : data ? (
        <>
          <section className="rounded-xl border bg-card p-4" aria-label="Today's progress">
            <p className="text-base font-bold">
              {taken} of {doses.length} doses taken today
            </p>
            <Progress value={percent} className="mt-3 h-3" />
          </section>

          <HomeFamilyCard onOpenFamily={() => setFamilyOpen(true)} />

          {data.medicines.length === 0 ? (
            <section className="space-y-4 rounded-xl border bg-card p-6 text-center" aria-label="No medicines yet">
              <Pill className="mx-auto size-10 text-primary" aria-hidden />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">No medicines yet</h2>
                <p className="text-sm text-muted-foreground">
                  Add your first medicine routine or keep track of what is in your home cabinet.
                </p>
              </div>
              <MedicineFormDialog defaultCategory="active">
                <Button className="h-12 w-full text-base font-bold [&_svg]:size-5">
                  <Plus /> Add Medicine
                </Button>
              </MedicineFormDialog>
            </section>
          ) : doses.length === 0 ? (
            <section className="space-y-3 rounded-xl border bg-card p-5 text-center" aria-label="No active doses">
              <p className="text-base font-bold text-foreground">No doses scheduled today</p>
              <p className="text-sm text-muted-foreground">
                Your active routines are paused or stored in your Home Cabinet.
              </p>
              <MedicineFormDialog defaultCategory="active">
                <Button variant="outline" className="h-11 bg-card text-sm font-bold [&_svg]:size-4">
                  <Plus /> Add Medicine
                </Button>
              </MedicineFormDialog>
            </section>
          ) : (
            TIME_SLOTS.map((slot) => {
              const inSlot = doses.filter((d) => slotOf(d.time) === slot);
              if (inSlot.length === 0) return null;
              return (
                <section key={slot} className="space-y-3">
                  <h2 className="text-base font-bold tracking-wide text-muted-foreground uppercase">{slot}</h2>
                  {inSlot.map((dose) => (
                    <DoseCard
                      key={dose.key}
                      dose={dose}
                      status={log[dose.key]}
                      onTake={() => takeDose(dose.medicine.id, dose.time)}
                      onSkip={() => skipDose(dose.medicine.id, dose.time)}
                      onUndo={() => undoDose(dose.medicine.id, dose.time)}
                    />
                  ))}
                </section>
              );
            })
          )}
        </>
      ) : null}
    </div>
  );
}
