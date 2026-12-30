import { describe, expect, it } from "vitest";
import { doseKey } from "@/lib/medman/calc";
import {
  memberStatusSummary,
  memberTodayStatusDoses,
  memberUpcomingDoses,
  type MemberSyncSnapshot,
} from "@/lib/medman/sync";
import type { Medicine } from "@/lib/medman/types";

const NIGHT_MED: Medicine = {
  id: "med-night-11",
  name: "TestMed",
  strength: "10mg",
  type: "Tablet",
  category: "active",
  status: "active",
  doseQty: 1,
  unit: "tab",
  times: ["23:00"],
  food: "After Food",
  course: { kind: "ongoing" },
  stock: 10,
  expiry: "2027-12",
};

function makeSnapshot(status?: "taken" | "skipped"): MemberSyncSnapshot {
  const key = doseKey(NIGHT_MED.id, "23:00");
  return {
    medicines: [NIGHT_MED],
    data: {
      medicines: [NIGHT_MED],
      doseLog: status ? { "2026-12-30": { [key]: status } } : {},
      deducted: {},
      doseNames: {},
    },
  };
}

describe("family member detail sheet time boundary (11:00 PM dose)", () => {
  it("at 10:59 PM keeps an unlogged 11:00 PM dose in Upcoming only", () => {
    const now = new Date(2026, 11, 30, 22, 59);
    const snapshot = makeSnapshot();

    expect(memberTodayStatusDoses(snapshot, now)).toEqual([]);
    const upcoming = memberUpcomingDoses(snapshot, now);
    expect(upcoming.some((d) => d.key === `today-${doseKey(NIGHT_MED.id, "23:00")}`)).toBe(true);
    expect(memberStatusSummary(snapshot, now)).toEqual({ text: "Next: 11:00 PM", allDone: false });
  });

  it("at exactly 11:00 PM keeps an unlogged 11:00 PM dose in Upcoming only", () => {
    const now = new Date(2026, 11, 30, 23, 0);
    const snapshot = makeSnapshot();

    expect(memberTodayStatusDoses(snapshot, now)).toEqual([]);
    const upcoming = memberUpcomingDoses(snapshot, now);
    expect(upcoming.some((d) => d.key === `today-${doseKey(NIGHT_MED.id, "23:00")}`)).toBe(true);
    expect(memberStatusSummary(snapshot, now)).toEqual({ text: "Next: 11:00 PM", allDone: false });
  });

  it("at 11:01 PM moves an unlogged 11:00 PM dose to Today's Status as Pending only", () => {
    const now = new Date(2026, 11, 30, 23, 1);
    const snapshot = makeSnapshot();

    const today = memberTodayStatusDoses(snapshot, now);
    expect(today).toHaveLength(1);
    expect(today[0]).toMatchObject({ name: "TestMed", time: "23:00", status: "pending" });

    const upcoming = memberUpcomingDoses(snapshot, now);
    expect(upcoming.some((d) => d.key === `today-${doseKey(NIGHT_MED.id, "23:00")}`)).toBe(false);
    expect(memberStatusSummary(snapshot, now)).toEqual({ text: "0/1 taken", allDone: false });
  });

  it("once marked taken at 10:14 PM shows in Today's Status as Taken only (not Upcoming)", () => {
    const now = new Date(2026, 11, 30, 22, 14);
    const snapshot = makeSnapshot("taken");

    const today = memberTodayStatusDoses(snapshot, now);
    expect(today).toHaveLength(1);
    expect(today[0]).toMatchObject({ name: "TestMed", time: "23:00", status: "taken" });

    const upcoming = memberUpcomingDoses(snapshot, now);
    expect(upcoming.some((d) => d.key === `today-${doseKey(NIGHT_MED.id, "23:00")}`)).toBe(false);
    expect(memberStatusSummary(snapshot, now)).toEqual({ text: "1/1 taken", allDone: true });
  });
});
