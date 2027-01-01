import type { Course, DoseStatus, MedManData, Medicine } from "./types";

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
      return "Chronic / Daily";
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

const PLAIN_NUMBER = /^\d+(?:\.\d+)?$/;
/** Units that may be typed after a space: "Dolo 650 mg". */
const SPACED_UNITS = new Set(["mg", "mcg", "µg", "μg", "g", "ml", "l", "iu", "%"]);

/**
 * Splits the single "Name & Strength" box.
 * "Dolo 650" -> "Dolo" + "650mg" (a bare number gets "mg"),
 * "Dolo 650 mg" -> "Dolo" + "650mg" (number and unit are joined),
 * "Dolo 650mg" -> "Dolo" + "650mg" (kept as typed).
 */
export function splitNameStrength(text: string): { name: string; strength: string } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const last = words.at(-1);
  const prev = words.at(-2);
  if (words.length > 2 && last && prev && PLAIN_NUMBER.test(prev) && SPACED_UNITS.has(last.toLowerCase())) {
    return { name: words.slice(0, -2).join(" "), strength: `${prev}${last}` };
  }
  if (words.length > 1 && last && PLAIN_NUMBER.test(last)) {
    return { name: words.slice(0, -1).join(" "), strength: `${last}mg` };
  }
  if (words.length > 1 && last && /^\d/.test(last)) {
    return { name: words.slice(0, -1).join(" "), strength: last };
  }
  return { name: words.join(" "), strength: "" };
}

function nameKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function strengthKey(strength: string): string {
  const s = strength.toLowerCase().replace(/\s+/g, "");
  return PLAIN_NUMBER.test(s) ? `${s}mg` : s;
}

/** An existing medicine with the same name, strength, category and expiry: a new entry tops it up instead. */
export function findDuplicate(
  medicines: Medicine[],
  candidate: Pick<Medicine, "name" | "strength" | "category" | "expiry">,
  /** The medicine being edited, which must not match itself. */
  excludeId?: string,
): Medicine | undefined {
  return medicines.find(
    (m) =>
      m.id !== excludeId &&
      nameKey(m.name) === nameKey(candidate.name) &&
      strengthKey(m.strength) === strengthKey(candidate.strength) &&
      m.category === candidate.category &&
      m.expiry === candidate.expiry,
  );
}

export type ExpiryStatus = "expired" | "soon" | "ok";

/** How many days ahead counts as "Expiring Soon". */
export const EXPIRING_SOON_DAYS = 60;

/** A medicine is good until the end of its expiry month ("YYYY-MM"). */
export function expiryStatus(expiry: string, now: Date = new Date()): ExpiryStatus {
  const [year, month] = expiry.split("-").map(Number);
  if (!year || !month) return "ok";
  const end = new Date(year, month, 1); // first day after the expiry month
  if (end <= now) return "expired";
  const limit = new Date(now);
  limit.setDate(limit.getDate() + EXPIRING_SOON_DAYS);
  return end <= limit ? "soon" : "ok";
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
    ...data,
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
    ...data,
    medicines: back > 0 ? changeStock(data.medicines, medId, back) : data.medicines,
    doseLog: { ...data.doseLog, [day]: without(data.doseLog[day], key) },
    deducted: { ...data.deducted, [day]: without(data.deducted[day], key) },
  };
}

/** Delete a medicine, keeping its name so its past doses still show in Dose History. */
export function removeMedicine(data: MedManData, medId: string): MedManData {
  const med = data.medicines.find((m) => m.id === medId);
  if (!med) return data;
  return {
    ...data,
    medicines: data.medicines.filter((m) => m.id !== medId),
    doseNames: { ...data.doseNames, [medId]: { name: med.name, strength: med.strength } },
  };
}

/** An edited medicine now matches another card: add its stock to that card and delete it. */
export function mergeMedicine(data: MedManData, fromId: string, intoId: string, qty: number): MedManData {
  if (fromId === intoId || !data.medicines.some((m) => m.id === intoId)) return data;
  const removed = removeMedicine(data, fromId);
  return {
    ...removed,
    medicines: removed.medicines.map((m) => (m.id === intoId ? { ...m, stock: roundQty(m.stock + qty) } : m)),
  };
}

/** The date key for `days` days before `now`. */
export function dayKeyAgo(days: number, now: Date = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  return todayKey(d);
}

export type HistoryEntry = { key: string; name: string; strength: string; time: string; status: DoseStatus };
export type HistoryDay = { label: string; date: string; entries: HistoryEntry[]; taken: number; skipped: number };

const HISTORY_LABELS = ["Yesterday", "2 Days Ago", "3 Days Ago"];
const RECENT_HISTORY_LABELS = ["Today", "Yesterday", "2 Days Ago"];

function buildHistoryDay(data: MedManData, label: string, date: string): HistoryDay {
  const entries = Object.entries(data.doseLog[date] ?? {})
    .flatMap(([key, status]): HistoryEntry[] => {
      const [medId = "", time = ""] = key.split("@");
      const med = data.medicines.find((m) => m.id === medId) ?? data.doseNames[medId];
      return med ? [{ key, name: med.name, strength: med.strength, time, status }] : [];
    })
    .sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
  const taken = entries.filter((e) => e.status === "taken").length;
  return { label, date, entries, taken, skipped: entries.length - taken };
}

/** What was taken or skipped on each of the past 3 previous days (excluding today), newest day first. */
export function historyDays(data: MedManData, now: Date = new Date()): HistoryDay[] {
  return HISTORY_LABELS.map((label, i) => buildHistoryDay(data, label, dayKeyAgo(i + 1, now)));
}

/** What was taken or skipped for Today, Yesterday, and 2 Days Ago (strictly 3 days), newest first. */
export function recentHistoryDays(data: MedManData, now: Date = new Date()): HistoryDay[] {
  return RECENT_HISTORY_LABELS.map((label, i) => buildHistoryDay(data, label, dayKeyAgo(i, now)));
}
