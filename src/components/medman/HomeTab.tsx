import { useState } from "react";
import { Progress } from "@/components/ui/progress";
import { slotOf, TIME_SLOTS, todayKey, todaysDoses } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import { DoseCard } from "./DoseCard";
import { HomeFamilyCard } from "./HomeFamilyCard";
import { HomeMenu } from "./HomeMenu";

export function HomeTab() {
  const { data, takeDose, skipDose, undoDose } = useMedStore();
  const [familyOpen, setFamilyOpen] = useState(false);
  if (!data) return null;

  const now = new Date();
  const doses = todaysDoses(data.medicines);
  const log = data.doseLog[todayKey(now)] ?? {};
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

      <section className="rounded-xl border bg-card p-4" aria-label="Today's progress">
        <p className="text-base font-bold">
          {taken} of {doses.length} doses taken today
        </p>
        <Progress value={percent} className="mt-3 h-3" />
      </section>

      <HomeFamilyCard onOpenFamily={() => setFamilyOpen(true)} />

      {TIME_SLOTS.map((slot) => {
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
      })}
    </div>
  );
}
