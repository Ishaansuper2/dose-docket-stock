import type { SupabaseClient } from "@supabase/supabase-js";
import {
  dayKeyAgo,
  doseKey,
  formatTime,
  MEDICINE_FORMS,
  roundQty,
  todayKey,
  todaysDoses,
} from "./calc";
import { fetchLinkedHouseholds, type LinkedHousehold } from "./family";
import { SAMPLE_MEDICINES } from "./sample-data";
import type { Course, DoseLog, DoseStatus, FoodTiming, MedManData, Medicine } from "./types";

export type DbMedicineRow = {
  id: string;
  user_id: string;
  household_id: string | null;
  name: string;
  strength: string | null;
  form: string | null;
  category: "active" | "cabinet";
  dose_amount: number | string | null;
  times: string[] | null;
  food_timing: string | null;
  ongoing: boolean;
  course_days_remaining: number | null;
  stock: number | string;
  expiry_month: string | null;
  paused: boolean;
};

export type DbDoseLogRow = {
  id: string;
  user_id: string;
  household_id: string | null;
  medicine_id: string | null;
  medicine_name: string;
  strength: string | null;
  dose_date: string;
  scheduled_time: string;
  status: DoseStatus;
  taken_amount: number | string;
  logged_at: string;
};

export type DoseLogMeta = {
  id: string;
  status: DoseStatus;
  takenAmount: number;
};

export type MemberSyncSnapshot = {
  medicines: Medicine[];
  data: MedManData;
};

export type UserSyncSnapshot = {
  households: LinkedHousehold[];
  activeHouseholdId: string | null;
  data: MedManData;
  logMetaByDay: Record<string, Record<string, DoseLogMeta>>;
  memberSnapshots: Record<string, MemberSyncSnapshot>;
};

const VALID_FOODS: FoodTiming[] = ["Before Food", "After Food", "Any Time"];

function normalizeFood(raw: string | null): FoodTiming {
  return VALID_FOODS.find((f) => f === raw) ?? "After Food";
}

function unitForForm(form: string | null): string {
  return MEDICINE_FORMS.find((f) => f.type === form)?.unit ?? "tab";
}

export function dbRowToMedicine(row: DbMedicineRow): Medicine {
  const form = row.form?.trim() || MEDICINE_FORMS[0].type;
  const course: Course =
    row.category === "cabinet"
      ? { kind: "asNeeded" }
      : row.ongoing
        ? { kind: "ongoing" }
        : {
            kind: "fixed",
            totalDays: Math.max(1, Number(row.course_days_remaining ?? 1)),
            daysLeft: Math.max(0, Number(row.course_days_remaining ?? 0)),
          };

  return {
    id: String(row.id),
    name: String(row.name),
    strength: row.strength ?? "",
    type: form,
    category: row.category === "cabinet" ? "cabinet" : "active",
    status: row.paused ? "paused" : "active",
    doseQty: Math.max(0, Number(row.dose_amount ?? 1)),
    unit: unitForForm(form),
    times: Array.isArray(row.times) ? [...row.times].sort() : [],
    food: normalizeFood(row.food_timing),
    course,
    stock: roundQty(Math.max(0, Number(row.stock ?? 0))),
    expiry: row.expiry_month ?? "",
  };
}

export function medicineToDbPayload(
  medicine: Medicine,
  userId: string,
  householdId: string | null,
) {
  const isActive = medicine.category === "active";
  return {
    user_id: userId,
    household_id: householdId,
    name: medicine.name.trim(),
    strength: medicine.strength.trim() || null,
    form: medicine.type,
    category: medicine.category,
    dose_amount: isActive ? medicine.doseQty : 1,
    times: isActive ? [...medicine.times].sort() : [],
    food_timing: medicine.food,
    ongoing: isActive ? medicine.course.kind !== "fixed" : true,
    course_days_remaining:
      isActive && medicine.course.kind === "fixed" ? medicine.course.daysLeft : null,
    stock: roundQty(Math.max(0, medicine.stock)),
    expiry_month: medicine.expiry || null,
    paused: medicine.status === "paused",
  };
}

export function buildMedManDataFromRows(
  medRows: DbMedicineRow[],
  logRows: DbDoseLogRow[],
): {
  data: MedManData;
  logMetaByDay: Record<string, Record<string, DoseLogMeta>>;
} {
  const medicines = medRows.map(dbRowToMedicine);
  const medIdSet = new Set(medicines.map((m) => m.id));
  const doseLog: DoseLog = {};
  const deducted: Record<string, Record<string, number>> = {};
  const doseNames: Record<string, { name: string; strength: string }> = {};
  const logMetaByDay: Record<string, Record<string, DoseLogMeta>> = {};

  for (const row of logRows) {
    const day = String(row.dose_date);
    const time = String(row.scheduled_time);
    const medRef =
      row.medicine_id && medIdSet.has(row.medicine_id)
        ? row.medicine_id
        : row.medicine_id ?? `deleted-${row.id}`;
    const key = doseKey(medRef, time);
    const amount = roundQty(Math.max(0, Number(row.taken_amount ?? 0)));

    if (!medIdSet.has(medRef)) {
      doseNames[medRef] = {
        name: row.medicine_name,
        strength: row.strength ?? "",
      };
    }

    if (!doseLog[day]) doseLog[day] = {};
    doseLog[day]![key] = row.status;

    if (!logMetaByDay[day]) logMetaByDay[day] = {};
    logMetaByDay[day]![key] = {
      id: String(row.id),
      status: row.status,
      takenAmount: amount,
    };

    if (row.status === "taken" && amount > 0) {
      if (!deducted[day]) deducted[day] = {};
      deducted[day]![key] = amount;
    }
  }

  return {
    data: { medicines, doseLog, deducted, doseNames },
    logMetaByDay,
  };
}

/**
 * Ensures the signed-in user's own medicines and dose_logs carry their active
 * household_id when they belong to a Family Circle.
 */
export async function backfillHouseholdId(
  client: SupabaseClient,
  userId: string,
  householdId: string,
): Promise<void> {
  const [medsRes, logsRes] = await Promise.all([
    client
      .from("medicines")
      .update({ household_id: householdId })
      .eq("user_id", userId)
      .is("household_id", null),
    client
      .from("dose_logs")
      .update({ household_id: householdId })
      .eq("user_id", userId)
      .is("household_id", null),
  ]);

  if (medsRes.error) throw medsRes.error;
  if (logsRes.error) throw logsRes.error;
}

const MEDICINE_COLUMNS =
  "id, user_id, household_id, name, strength, form, category, dose_amount, times, food_timing, ongoing, course_days_remaining, stock, expiry_month, paused";
const DOSE_LOG_COLUMNS =
  "id, user_id, household_id, medicine_id, medicine_name, strength, dose_date, scheduled_time, status, taken_amount, logged_at";

export async function fetchUserSyncSnapshot(
  client: SupabaseClient,
  userId: string,
): Promise<UserSyncSnapshot> {
  const households = await fetchLinkedHouseholds(client, userId);
  const activeHouseholdId = households[0]?.id ?? null;

  // Backfill any null household_id rows belonging to the signed-in user.
  if (activeHouseholdId) {
    await backfillHouseholdId(client, userId, activeHouseholdId);
  }

  // Fetch today, yesterday, and 2 days ago (strictly 3 dose_date values).
  const earliestDate = dayKeyAgo(2);

  const [medsRes, logsRes] = await Promise.all([
    client
      .from("medicines")
      .select(MEDICINE_COLUMNS)
      .order("created_at", { ascending: true }),
    client
      .from("dose_logs")
      .select(DOSE_LOG_COLUMNS)
      .gte("dose_date", earliestDate)
      .order("dose_date", { ascending: false })
      .order("scheduled_time", { ascending: true }),
  ]);

  if (medsRes.error) throw medsRes.error;
  if (logsRes.error) throw logsRes.error;

  const allMeds = (medsRes.data ?? []) as DbMedicineRow[];
  const allLogs = (logsRes.data ?? []) as DbDoseLogRow[];

  const myMeds = allMeds.filter((r) => r.user_id === userId);
  const myLogs = allLogs.filter((r) => r.user_id === userId);
  const builtMine = buildMedManDataFromRows(myMeds, myLogs);

  const otherMemberIds = new Set<string>();
  for (const h of households) {
    for (const m of h.members) {
      if (m.user_id !== userId) otherMemberIds.add(m.user_id);
    }
  }

  const memberSnapshots: Record<string, MemberSyncSnapshot> = {};
  for (const memberId of otherMemberIds) {
    const memberMedRows = allMeds.filter((r) => r.user_id === memberId);
    const memberLogRows = allLogs.filter((r) => r.user_id === memberId);
    const built = buildMedManDataFromRows(memberMedRows, memberLogRows);
    memberSnapshots[memberId] = {
      medicines: built.data.medicines,
      data: built.data,
    };
  }

  return {
    households,
    activeHouseholdId,
    data: builtMine.data,
    logMetaByDay: builtMine.logMetaByDay,
    memberSnapshots,
  };
}

export async function insertMedicineRow(
  client: SupabaseClient,
  userId: string,
  householdId: string | null,
  medicine: Medicine,
): Promise<Medicine> {
  const payload = medicineToDbPayload(medicine, userId, householdId);
  const { data, error } = await client
    .from("medicines")
    .insert(payload)
    .select(MEDICINE_COLUMNS)
    .single();
  if (error) throw error;
  return dbRowToMedicine(data as DbMedicineRow);
}

export async function updateMedicineRow(
  client: SupabaseClient,
  userId: string,
  householdId: string | null,
  medicine: Medicine,
): Promise<Medicine> {
  const payload = medicineToDbPayload(medicine, userId, householdId);
  const { data, error } = await client
    .from("medicines")
    .update(payload)
    .eq("id", medicine.id)
    .eq("user_id", userId)
    .select(MEDICINE_COLUMNS)
    .single();
  if (error) throw error;
  return dbRowToMedicine(data as DbMedicineRow);
}

export async function deleteMedicineRow(
  client: SupabaseClient,
  userId: string,
  medId: string,
): Promise<void> {
  const { error } = await client
    .from("medicines")
    .delete()
    .eq("id", medId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function updateMedicineStockRow(
  client: SupabaseClient,
  userId: string,
  medId: string,
  newStock: number,
): Promise<void> {
  const safeStock = roundQty(Math.max(0, newStock));
  const { error } = await client
    .from("medicines")
    .update({ stock: safeStock })
    .eq("id", medId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function updateMedicinePausedRow(
  client: SupabaseClient,
  userId: string,
  medId: string,
  paused: boolean,
): Promise<void> {
  const { error } = await client
    .from("medicines")
    .update({ paused })
    .eq("id", medId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function insertDoseLogRow(
  client: SupabaseClient,
  params: {
    userId: string;
    householdId: string | null;
    medicineId: string;
    medicineName: string;
    strength: string;
    doseDate: string;
    scheduledTime: string;
    status: DoseStatus;
    takenAmount: number;
  },
): Promise<string> {
  const { data, error } = await client
    .from("dose_logs")
    .insert({
      user_id: params.userId,
      household_id: params.householdId,
      medicine_id: params.medicineId,
      medicine_name: params.medicineName,
      strength: params.strength || null,
      dose_date: params.doseDate,
      scheduled_time: params.scheduledTime,
      status: params.status,
      taken_amount: roundQty(Math.max(0, params.takenAmount)),
    })
    .select("id")
    .single();
  if (error) throw error;
  return String((data as { id: string }).id);
}

export async function deleteDoseLogRow(
  client: SupabaseClient,
  userId: string,
  logId: string,
): Promise<void> {
  const { error } = await client
    .from("dose_logs")
    .delete()
    .eq("id", logId)
    .eq("user_id", userId);
  if (error) throw error;
}

/**
 * Inserts the 4 sample medicines strictly into the signed-in user's account.
 * Skips safely if the user already has any medicines so real data is never duplicated.
 */
export async function seedSampleMedicinesForUser(
  client: SupabaseClient,
  userId: string,
  householdId: string | null,
): Promise<{ added: number; skipped: boolean }> {
  const { count, error: countError } = await client
    .from("medicines")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (countError) throw countError;

  if ((count ?? 0) > 0) {
    return { added: 0, skipped: true };
  }

  const payloads = SAMPLE_MEDICINES.map((m) => medicineToDbPayload(m, userId, householdId));
  const { error } = await client.from("medicines").insert(payloads);
  if (error) throw error;

  return { added: payloads.length, skipped: false };
}

/**
 * Concise real status line for a linked member's Home mini-card.
 */
export function memberStatusSummary(
  snapshot: MemberSyncSnapshot | undefined,
  now: Date = new Date(),
): { text: string; allDone: boolean } {
  if (!snapshot || snapshot.medicines.length === 0) {
    return { text: "No meds yet", allDone: false };
  }

  const doses = todaysDoses(snapshot.medicines);
  if (doses.length === 0) {
    return { text: "No doses today", allDone: false };
  }

  const today = todayKey(now);
  const log = snapshot.data.doseLog[today] ?? {};
  const takenCount = doses.filter((d) => log[d.key] === "taken").length;
  const loggedCount = doses.filter((d) => Boolean(log[d.key])).length;

  if (takenCount === doses.length) {
    return { text: `${takenCount}/${doses.length} taken`, allDone: true };
  }

  const nextPending = doses.find((d) => !log[d.key]);
  if (takenCount === 0 && loggedCount === 0 && nextPending) {
    return { text: `Next: ${formatTime(nextPending.time)}`, allDone: false };
  }

  return { text: `${takenCount}/${doses.length} taken`, allDone: false };
}

export type MemberUpcomingDose = {
  key: string;
  name: string;
  strength: string;
  whenLabel: string;
  doseQty: number;
  unit: string;
  food: FoodTiming;
};

/** Up to 3 real upcoming doses (unlogged today, then tomorrow). */
export function memberUpcomingDoses(
  snapshot: MemberSyncSnapshot | undefined,
  now: Date = new Date(),
): MemberUpcomingDose[] {
  if (!snapshot) return [];
  const doses = todaysDoses(snapshot.medicines);
  if (doses.length === 0) return [];

  const today = todayKey(now);
  const log = snapshot.data.doseLog[today] ?? {};
  const pendingToday: MemberUpcomingDose[] = doses
    .filter((d) => !log[d.key])
    .map((d) => ({
      key: `today-${d.key}`,
      name: d.medicine.name,
      strength: d.medicine.strength,
      whenLabel: formatTime(d.time),
      doseQty: d.medicine.doseQty,
      unit: d.medicine.unit,
      food: d.medicine.food,
    }));

  if (pendingToday.length >= 3) {
    return pendingToday.slice(0, 3);
  }

  const tomorrow: MemberUpcomingDose[] = doses.map((d) => ({
    key: `tomorrow-${d.key}`,
    name: d.medicine.name,
    strength: d.medicine.strength,
    whenLabel: `Tomorrow, ${formatTime(d.time)}`,
    doseQty: d.medicine.doseQty,
    unit: d.medicine.unit,
    food: d.medicine.food,
  }));

  return [...pendingToday, ...tomorrow].slice(0, 3);
}
