import type { Course, Medicine } from "./types";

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

export function formatQty(qty: number, unit: string): string {
  return `${qty} ${unit}${qty === 1 ? "" : "s"}`;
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
