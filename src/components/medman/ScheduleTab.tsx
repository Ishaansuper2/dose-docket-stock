import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { courseLabel, formatQty, formatTime } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import { PillBadge } from "./Pill";

function AddMedicineDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="h-12 w-full text-base font-bold [&_svg]:size-5">
          <Plus /> Add Medicine
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[390px] rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Add Medicine</DialogTitle>
          <DialogDescription className="text-base">
            The form for adding a medicine is coming in the next step.
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-base">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-bold">{value}</dd>
    </div>
  );
}

export function ScheduleTab() {
  const { data } = useMedStore();
  if (!data) return null;
  const routines = data.medicines.filter((m) => m.category === "active");

  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <h1 className="text-3xl leading-tight font-bold">My Routines</h1>
        <AddMedicineDialog />
      </header>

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
          </article>
        ))}
      </div>
    </div>
  );
}
