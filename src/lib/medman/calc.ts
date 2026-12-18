import type { Course, MedManData, Medicine } from "./types";

export type StockLevel = "danger" | "warning" | "ok";
export type TimeSlot = "Morning" | "Afternoon" | "Night";

export const TIME_SLOTS: TimeSlot[] = ["Morning", "Afternoon", "Night"];

/** Units used per day from the schedule. */
export function dailyUse(m: Pick<Medicine, "doseQty" | "times">): number {
  return m.doseQty * m.times.length;
}

/** Whole days the current stock lasts, or null when there is no daily schedule. */
export function daysLeft(m: Pick<Medicine, "doseQty" | "times" | "stock">): number | null {
  const use = dailyUse(m);
  if (use <= 0) return null;
  return Math.floor(m.stock / use);
}

/** Red at 3 days or fewer, amber at 4–7 days, teal above 7. */
export function stockLevel(days: number | null): StockLevel {
  if (days === null) return "ok";
  if (days <= 3) return "danger";
  if (days <= 7) return "warning";
  return "ok";
}

export function slotOf(time: string): TimeSlot {
  const hour = Number(time.split(":")[0] ?? 0);
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Night";
}

export function formatTime(time: string): string {
  const [h = "0", m = "00"] = time.split(":");
  const hour = Number(h);
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${m} ${suffix}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatExpiry(expiry: string): string {
  const [y = "", m = "1"] = expiry.split("-");
  return `${MONTHS[Number(m) - 1] ?? ""} ${y}`.trim();
}

export function pluralUnit(unit: string): string {
  return unit === "ml" ? unit : `${unit}s`;
}

export function formatQty(qty: number, unit: string): string {
  return `${qty} ${qty > 0 && qty <= 1 ? unit : pluralUnit(unit)}`;
}

export function courseLabel(course: Course): string {
  switch (course.kind) {
    case "ongoing":
      return "Ongoing";
    case "asNeeded":
      return "As Needed";
    case "fixed":
      return `${course.totalDays}-day course (${course.daysLeft} ${course.daysLeft === 1 ? "day" : "days"} left)`;
  }
}

export function todayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function doseKey(medId: string, time: string): string {
  return `${medId}@${time}`;
}

export type TodayDose = { medicine: Medicine; time: string; key: string };

/** Today's scheduled doses for active routines, in chronological order. */
export function todaysDoses(medicines: Medicine[]): TodayDose[] {
  return medicines
    .filter((m) => m.category === "active" && m.status === "active")
    .flatMap((m) => m.times.map((time) => ({ medicine: m, time, key: doseKey(m.id, time) })))
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Keeps stock counts free of floating-point noise (0.1 + 0.2). */
export function roundQty(n: number): number {
  return Math.round(n * 100) / 100;
}

export const MEDICINE_FORMS = [
  { type: "Tablet", unit: "tab" },
  { type: "Capsule", unit: "cap" },
  { type: "Syrup ml", unit: "ml" },
  { type: "Drops", unit: "drop" },
] as const;

/** "Pan-D 40mg" -> name "Pan-D", strength "40mg". The strength is a last word that starts with a digit. */
export function splitNameStrength(text: string): { name: string; strength: string } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const last = words.at(-1);
  if (words.length > 1 && last && /^\d/.test(last)) {
    return { name: words.slice(0, -1).join(" "), strength: last };
  }
  return { name: words.join(" "), strength: "" };
}

function without<T>(record: Record<string, T> | undefined, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record ?? {}).filter(([k]) => k !== key));
}

function changeStock(medicines: Medicine[], medId: string, delta: number): Medicine[] {
  return medicines.map((m) => (m.id === medId ? { ...m, stock: Math.max(0, roundQty(m.stock + delta)) } : m));
}

/** Take: mark the dose taken and deduct the dose from stock, never below 0. Does nothing when out of stock. */
export function takeDose(data: MedManData, medId: string, time: string, day: string): MedManData {
  const key = doseKey(medId, time);
  const med = data.medicines.find((m) => m.id === medId);
  if (!med || med.stock <= 0 || data.doseLog[day]?.[key]) return data;
  const used = Math.min(med.stock, med.doseQty);
  return {
    medicines: changeStock(data.medicines, medId, -used),
    doseLog: { ...data.doseLog, [day]: { ...data.doseLog[day], [key]: "taken" } },
    deducted: { ...data.deducted, [day]: { ...data.deducted[day], [key]: used } },
  };
}

/** Skip: mark the dose skipped without touching stock. */
export function skipDose(data: MedManData, medId: string, time: string, day: string): MedManData {
  const key = doseKey(medId, time);
  if (data.doseLog[day]?.[key]) return data;
  return { ...data, doseLog: { ...data.doseLog, [day]: { ...data.doseLog[day], [key]: "skipped" } } };
}

/** Undo: back to pending, and put back whatever "Take" deducted. */
export function undoDose(data: MedManData, medId: string, time: string, day: string): MedManData {
  const key = doseKey(medId, time);
  if (!data.doseLog[day]?.[key]) return data;
  const back = data.deducted[day]?.[key] ?? 0;
  return {
    medicines: back > 0 ? changeStock(data.medicines, medId, back) : data.medicines,
    doseLog: { ...data.doseLog, [day]: without(data.doseLog[day], key) },
    deducted: { ...data.deducted, [day]: without(data.deducted[day], key) },
  };
}
