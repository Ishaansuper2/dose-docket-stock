import { Camera, Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { findDuplicate, formatExpiry, MEDICINE_FORMS, roundQty, splitNameStrength } from "@/lib/medman/calc";
import { useMedStore } from "@/lib/medman/store";
import type { FoodTiming, Medicine } from "@/lib/medman/types";
import { cn } from "@/lib/utils";

type Category = Medicine["category"];

const FOODS: FoodTiming[] = ["Before Food", "After Food", "Any Time"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FIELD = "h-12 text-lg md:text-lg";
const LABEL = "text-base";

/** Add (no `medicine`) or edit a medicine. The trigger button is passed as children. */
export function MedicineFormDialog({
  medicine,
  defaultCategory,
  children,
}: {
  medicine?: Medicine;
  defaultCategory: Category;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [scanNote, setScanNote] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setScanNote(false);
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">{medicine ? "Edit Medicine" : "Add Medicine"}</DialogTitle>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <DialogDescription className="text-base">
              {medicine ? "Change the details, then save." : "Fill in the details, then save."}
            </DialogDescription>
            {/* Demo only: shows a note, never asks for the camera. */}
            {!medicine && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="-mr-3 size-11 bg-card [&_svg]:size-5"
                aria-label="Scan prescription"
                onClick={() => setScanNote(true)}
              >
                <Camera />
              </Button>
            )}
          </div>
        </DialogHeader>
        {scanNote && (
          <p role="status" className="rounded-lg bg-accent px-3 py-2.5 text-base text-accent-foreground">
            Prescription Scanner is in development — soon you'll be able to snap a photo of a prescription to
            auto-fill your routine.
          </p>
        )}
        {/* Mounted only while open, so the fields start fresh from the medicine each time. */}
        <MedicineForm medicine={medicine} defaultCategory={defaultCategory} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function MedicineForm({
  medicine,
  defaultCategory,
  onDone,
}: {
  medicine: Medicine | undefined;
  defaultCategory: Category;
  onDone: () => void;
}) {
  const { data, saveMedicine, deleteMedicine, mergeMedicine, togglePaused, restock } = useMedStore();
  const thisYear = new Date().getFullYear();
  const [expY = String(thisYear + 1), expM = "01"] = medicine?.expiry.split("-") ?? [];
  const wasActive = medicine?.category === "active";

  const [nameText, setNameText] = useState(medicine ? `${medicine.name} ${medicine.strength}`.trim() : "");
  const [type, setType] = useState<string>(
    MEDICINE_FORMS.find((f) => f.type === medicine?.type)?.type ?? MEDICINE_FORMS[0].type,
  );
  const [category, setCategory] = useState<Category>(medicine?.category ?? defaultCategory);
  const [stock, setStock] = useState(medicine ? String(medicine.stock) : "");
  const [month, setMonth] = useState(expM);
  const [year, setYear] = useState(expY);
  const [dose, setDose] = useState(wasActive ? String(medicine.doseQty) : "1");
  const [times, setTimes] = useState<string[]>(wasActive && medicine.times.length ? medicine.times : ["08:00"]);
  const [food, setFood] = useState<FoodTiming>(medicine?.food ?? "After Food");
  const [ongoing, setOngoing] = useState(medicine?.course.kind !== "fixed");
  const [days, setDays] = useState(medicine?.course.kind === "fixed" ? String(medicine.course.daysLeft) : "");
  const [tried, setTried] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const firstYear = Math.min(thisYear - 2, Number(year) || thisYear - 2);
  const years = Array.from({ length: thisYear + 10 - firstYear + 1 }, (_, i) => String(firstYear + i));

  const { name, strength } = splitNameStrength(nameText);
  const stockNum = Number(stock);
  const doseNum = Number(dose);
  const daysNum = Number(days);
  const isActive = category === "active";

  let problem: string | null = null;
  if (!name) problem = "Enter the medicine name.";
  else if (stock.trim() === "" || !Number.isFinite(stockNum) || stockNum < 0)
    problem = "Enter the current stock count (0 or more).";
  else if (isActive && !(Number.isFinite(doseNum) && doseNum > 0)) problem = "Enter the dose per intake (more than 0).";
  else if (isActive && times.some((t) => !t)) problem = "Fill in every scheduled time.";
  else if (isActive && new Set(times).size !== times.length) problem = "Each scheduled time must be different.";
  else if (isActive && !ongoing && !(Number.isInteger(daysNum) && daysNum > 0))
    problem = "Enter the number of days remaining.";

  function submit() {
    setTried(true);
    if (problem) return;
    const expiry = `${year}-${month}`;
    // Same name, strength, category and expiry as another card: combine with that one instead.
    const existing = findDuplicate(data?.medicines ?? [], { name, strength, category, expiry }, medicine?.id);
    if (existing) {
      const label = `${existing.name} ${existing.strength}`.trim();
      if (medicine) {
        mergeMedicine(medicine.id, existing.id, roundQty(stockNum));
        toast.success(`Merged into existing ${label} (${formatExpiry(existing.expiry)})`);
      } else {
        restock(existing.id, roundQty(stockNum));
        toast.success(`Added to existing ${label} stock`);
      }
      onDone();
      return;
    }
    const unit = MEDICINE_FORMS.find((f) => f.type === type)?.unit ?? "tab";
    const previousTotal = medicine?.course.kind === "fixed" ? medicine.course.totalDays : 0;
    saveMedicine({
      id: medicine?.id ?? `med-${Date.now().toString(36)}`,
      name,
      strength,
      type,
      unit,
      category,
      status: medicine?.status ?? "active",
      stock: roundQty(stockNum),
      expiry,
      food,
      ...(isActive
        ? {
            doseQty: doseNum,
            times: [...times].sort(),
            course: ongoing
              ? { kind: "ongoing" }
              : { kind: "fixed", totalDays: Math.max(previousTotal, daysNum), daysLeft: daysNum },
          }
        : { doseQty: 1, times: [], course: { kind: "asNeeded" } }),
    });
    onDone();
  }

  const segBase = "flex min-h-12 items-center justify-center rounded-lg px-2 py-1 text-center text-base font-bold";

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="med-name" className={LABEL}>
          Medicine Name &amp; Strength
        </Label>
        <Input
          id="med-name"
          value={nameText}
          onChange={(e) => setNameText(e.target.value)}
          placeholder="e.g. Pan-D 40mg"
          className={FIELD}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="med-form" className={LABEL}>
          Form / Unit
        </Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger id="med-form" className={FIELD}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MEDICINE_FORMS.map((f) => (
              <SelectItem key={f.type} value={f.type} className="min-h-11 text-base">
                {f.type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <p className={cn(LABEL, "leading-none font-medium")}>Category</p>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1" role="group" aria-label="Category">
          {(
            [
              ["active", "Active Routine"],
              ["cabinet", "Home Cabinet (As Needed)"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
              className={cn(segBase, category === value ? "bg-card text-primary shadow-xs" : "text-muted-foreground")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="med-stock" className={LABEL}>
          Current Stock Count
        </Label>
        <Input
          id="med-stock"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className={FIELD}
        />
      </div>

      <div className="space-y-2">
        <p className={cn(LABEL, "leading-none font-medium")}>Expiry Date</p>
        <div className="grid grid-cols-2 gap-3">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger aria-label="Expiry month" className={FIELD}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((label, i) => (
                <SelectItem key={label} value={String(i + 1).padStart(2, "0")} className="min-h-11 text-base">
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger aria-label="Expiry year" className={FIELD}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y} className="min-h-11 text-base">
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isActive && (
        <>
          <div className="space-y-2">
            <Label htmlFor="med-dose" className={LABEL}>
              Dose per intake
            </Label>
            <Input
              id="med-dose"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={dose}
              onChange={(e) => setDose(e.target.value)}
              className={FIELD}
            />
          </div>

          <div className="space-y-2">
            <p className={cn(LABEL, "leading-none font-medium")}>Scheduled Times</p>
            {times.map((t, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <Input
                  type="time"
                  aria-label={`Time ${i + 1}`}
                  value={t}
                  onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))}
                  className={FIELD}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-12 bg-card [&_svg]:size-5"
                  aria-label={`Remove time ${i + 1}`}
                  disabled={times.length === 1}
                  onClick={() => setTimes(times.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full bg-card text-base font-bold [&_svg]:size-5"
              onClick={() => setTimes([...times, ""])}
            >
              <Plus /> Add time
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="med-food" className={LABEL}>
              Food Timing
            </Label>
            <Select value={food} onValueChange={(v) => setFood(FOODS.find((f) => f === v) ?? "After Food")}>
              <SelectTrigger id="med-food" className={FIELD}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOODS.map((f) => (
                  <SelectItem key={f} value={f} className="min-h-11 text-base">
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <p className={cn(LABEL, "leading-none font-medium")}>Course Duration</p>
            <div className="flex min-h-12 items-center justify-between gap-3 rounded-lg border bg-card px-3">
              <Label htmlFor="med-ongoing" className={LABEL}>
                Ongoing (Daily)
              </Label>
              <Switch id="med-ongoing" checked={ongoing} onCheckedChange={setOngoing} />
            </div>
            {!ongoing && (
              <div className="space-y-2">
                <Label htmlFor="med-days" className={LABEL}>
                  Days remaining
                </Label>
                <Input
                  id="med-days"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className={FIELD}
                />
              </div>
            )}
          </div>
        </>
      )}

      {tried && problem && (
        <p role="alert" className="text-base font-bold text-destructive">
          {problem}
        </p>
      )}

      <Button type="submit" className="h-12 w-full text-base font-bold">
        {medicine ? "Save Changes" : "Save Medicine"}
      </Button>

      {medicine &&
        (confirmDelete ? (
          <div className="space-y-3 border-t pt-4">
            <p className="text-base font-bold">
              Delete {medicine.name} {medicine.strength}?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="destructive"
                className="h-12 text-base font-bold"
                onClick={() => {
                  deleteMedicine(medicine.id);
                  onDone();
                }}
              >
                Yes, delete
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 bg-card text-base font-bold"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className={cn("grid gap-3 border-t pt-4", medicine.category === "active" && "grid-cols-2")}>
            {/* Pause / Resume is for Active Routine items only. */}
            {medicine.category === "active" && (
              <Button
                type="button"
                variant="outline"
                className="h-12 bg-card text-base font-bold"
                onClick={() => {
                  togglePaused(medicine.id);
                  onDone();
                }}
              >
                {medicine.status === "active" ? "Pause" : "Resume"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="h-12 bg-card text-base font-bold text-destructive hover:text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </Button>
          </div>
        ))}
    </form>
  );
}
