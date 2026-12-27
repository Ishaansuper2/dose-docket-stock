import { describe, expect, it } from "vitest";
import {
  daysLeft,
  expiryStatus,
  findDuplicate,
  historyDays,
  mergeMedicine,
  recentHistoryDays,
  removeMedicine,
  skipDose,
  slotOf,
  splitNameStrength,
  stockLevel,
  takeDose,
  todaysDoses,
  undoDose,
} from "@/lib/medman/calc";
import { createSampleData, SAMPLE_MEDICINES } from "@/lib/medman/sample-data";

const byId = (id: string) => {
  const m = SAMPLE_MEDICINES.find((x) => x.id === id);
  if (!m) throw new Error(id);
  return m;
};

describe("stock rules", () => {
  it("calculates how many days stock lasts from the daily dose", () => {
    expect(daysLeft(byId("metformin-500"))).toBe(7); // 14 tabs, 2 a day
    expect(daysLeft(byId("telma-40"))).toBe(2); // 2 tabs, 1 a day
    expect(daysLeft(byId("augmentin-625"))).toBe(3); // 6 tabs, 2 a day
    expect(daysLeft(byId("dolo-650"))).toBeNull(); // as needed
  });

  it("is red at 3 days or fewer, amber at 4-7, teal above 7", () => {
    expect(stockLevel(0)).toBe("danger");
    expect(stockLevel(3)).toBe("danger");
    expect(stockLevel(4)).toBe("warning");
    expect(stockLevel(7)).toBe("warning");
    expect(stockLevel(8)).toBe("ok");
  });
});

describe("today's doses", () => {
  it("lists the 5 active sample doses in time order, without Home Cabinet meds", () => {
    const doses = todaysDoses(SAMPLE_MEDICINES);
    expect(doses.map((d) => d.time)).toEqual(["08:00", "08:00", "09:00", "20:00", "21:00"]);
    expect(doses.some((d) => d.medicine.id === "dolo-650")).toBe(false);
  });

  it("groups times into Morning, Afternoon and Night", () => {
    expect(slotOf("08:00")).toBe("Morning");
    expect(slotOf("14:00")).toBe("Afternoon");
    expect(slotOf("20:00")).toBe("Night");
  });
});

describe("take, skip and undo", () => {
  const DAY = "2026-12-18";
  // Anchor sample history before DAY so it never collides with these actions.
  const sampleData = () => createSampleData(new Date(2026, 11, 18, 10, 0));
  const stockOf = (data: ReturnType<typeof createSampleData>, id: string) =>
    data.medicines.find((m) => m.id === id)?.stock;

  it("Take marks the dose taken and deducts the dose amount from stock", () => {
    const after = takeDose(sampleData(), "metformin-500", "08:00", DAY);
    expect(after.doseLog[DAY]?.["metformin-500@08:00"]).toBe("taken");
    expect(stockOf(after, "metformin-500")).toBe(13);
    expect(daysLeft(after.medicines.find((m) => m.id === "metformin-500")!)).toBe(6);
  });

  it("deducts half doses", () => {
    const data = sampleData();
    data.medicines = data.medicines.map((m) => (m.id === "telma-40" ? { ...m, doseQty: 0.5 } : m));
    expect(stockOf(takeDose(data, "telma-40", "08:00", DAY), "telma-40")).toBe(1.5);
  });

  it("Undo after Take returns the dose to pending and puts the stock back", () => {
    const start = sampleData();
    const after = undoDose(takeDose(start, "metformin-500", "08:00", DAY), "metformin-500", "08:00", DAY);
    expect(after.doseLog[DAY]?.["metformin-500@08:00"]).toBeUndefined();
    expect(stockOf(after, "metformin-500")).toBe(14);
  });

  it("Skip marks the dose skipped without deducting, and Undo leaves stock alone", () => {
    const skipped = skipDose(sampleData(), "metformin-500", "08:00", DAY);
    expect(skipped.doseLog[DAY]?.["metformin-500@08:00"]).toBe("skipped");
    expect(stockOf(skipped, "metformin-500")).toBe(14);
    const undone = undoDose(skipped, "metformin-500", "08:00", DAY);
    expect(undone.doseLog[DAY]?.["metformin-500@08:00"]).toBeUndefined();
    expect(stockOf(undone, "metformin-500")).toBe(14);
  });

  it("never takes stock below 0 and does nothing when out of stock", () => {
    const data = sampleData();
    data.medicines = data.medicines.map((m) => (m.id === "telma-40" ? { ...m, stock: 0.5 } : m));
    const partial = takeDose(data, "telma-40", "08:00", DAY);
    expect(stockOf(partial, "telma-40")).toBe(0);
    expect(stockOf(undoDose(partial, "telma-40", "08:00", DAY), "telma-40")).toBe(0.5);

    const empty = sampleData();
    empty.medicines = empty.medicines.map((m) => (m.id === "telma-40" ? { ...m, stock: 0 } : m));
    const tried = takeDose(empty, "telma-40", "08:00", DAY);
    expect(stockOf(tried, "telma-40")).toBe(0);
    expect(tried.doseLog[DAY]?.["telma-40@08:00"]).toBeUndefined();
  });
});

describe("name & strength box", () => {
  it("adds mg to a bare number", () => {
    expect(splitNameStrength("Dolo 650")).toEqual({ name: "Dolo", strength: "650mg" });
    expect(splitNameStrength("Telma 40")).toEqual({ name: "Telma", strength: "40mg" });
  });

  it("joins a number and a unit typed with a space", () => {
    expect(splitNameStrength("Dolo 650 mg")).toEqual({ name: "Dolo", strength: "650mg" });
    expect(splitNameStrength("Thyronorm 50 mcg")).toEqual({ name: "Thyronorm", strength: "50mcg" });
    expect(splitNameStrength("Syrup 100 ml")).toEqual({ name: "Syrup", strength: "100ml" });
  });

  it("keeps a number+unit typed together", () => {
    expect(splitNameStrength("Dolo 650mg")).toEqual({ name: "Dolo", strength: "650mg" });
  });
});

describe("duplicate merging", () => {
  const dolo = { category: "cabinet", expiry: "2027-11" } as const;

  it("matches the same name, strength, category and expiry however it was typed", () => {
    for (const typed of ["Dolo 650", "dolo 650 mg", "DOLO 650mg"]) {
      expect(findDuplicate(SAMPLE_MEDICINES, { ...splitNameStrength(typed), ...dolo })?.id).toBe("dolo-650");
    }
  });

  it("keeps a different expiry, category or strength as a separate card", () => {
    const parsed = splitNameStrength("Dolo 650");
    expect(findDuplicate(SAMPLE_MEDICINES, { ...parsed, ...dolo, expiry: "2028-01" })).toBeUndefined();
    expect(findDuplicate(SAMPLE_MEDICINES, { ...parsed, ...dolo, category: "active" })).toBeUndefined();
    expect(findDuplicate(SAMPLE_MEDICINES, { ...splitNameStrength("Dolo 500"), ...dolo })).toBeUndefined();
  });
});

describe("expiry warnings", () => {
  const NOW = new Date(2026, 11, 20); // 20 Dec 2026

  it("is Expired when the expiry month is in the past", () => {
    expect(expiryStatus("2026-11", NOW)).toBe("expired");
    expect(expiryStatus("2025-12", NOW)).toBe("expired");
  });

  it("is Expiring Soon within the next 60 days", () => {
    expect(expiryStatus("2026-12", NOW)).toBe("soon");
    expect(expiryStatus("2027-01", NOW)).toBe("soon"); // ends 31 Jan, 42 days away
  });

  it("is fine beyond 60 days", () => {
    expect(expiryStatus("2027-02", NOW)).toBe("ok"); // ends 28 Feb, 70 days away
    expect(expiryStatus("2027-11", NOW)).toBe("ok");
  });
});

describe("merging duplicates on edit", () => {
  it("ignores the medicine being edited when looking for a duplicate", () => {
    const dolo = byId("dolo-650");
    expect(findDuplicate(SAMPLE_MEDICINES, dolo, "dolo-650")).toBeUndefined();
    expect(findDuplicate(SAMPLE_MEDICINES, dolo, "telma-40")?.id).toBe("dolo-650");
  });

  it("adds the edited item's stock to the matching card and deletes the duplicate", () => {
    const data = createSampleData();
    data.medicines.push({ ...byId("dolo-650"), id: "dolo-copy", stock: 5 });
    const merged = mergeMedicine(data, "dolo-copy", "dolo-650", 5);
    expect(merged.medicines.some((m) => m.id === "dolo-copy")).toBe(false);
    expect(merged.medicines.find((m) => m.id === "dolo-650")?.stock).toBe(17);
  });
});

describe("dose history", () => {
  const NOW = new Date(2026, 11, 21, 10, 0);

  it("starts with sample history for the past 3 days, grouped and counted per day", () => {
    const days = historyDays(createSampleData(NOW), NOW);
    expect(days.map((d) => d.label)).toEqual(["Yesterday", "2 Days Ago", "3 Days Ago"]);
    expect(days.map((d) => d.date)).toEqual(["2026-12-20", "2026-12-19", "2026-12-18"]);
    expect(days.map((d) => [d.taken, d.skipped])).toEqual([
      [4, 1],
      [4, 1],
      [3, 0],
    ]);
    expect(days[0]?.entries[0]).toMatchObject({ name: "Metformin", strength: "500mg", time: "08:00", status: "taken" });
  });

  it("shows today's Taken and Skipped actions as Yesterday on the next day", () => {
    let data = createSampleData(NOW);
    data = takeDose(data, "metformin-500", "08:00", "2026-12-21");
    data = skipDose(data, "telma-40", "08:00", "2026-12-21");
    const tomorrow = new Date(2026, 11, 22, 10, 0);
    const yesterday = historyDays(data, tomorrow)[0];
    expect(yesterday?.entries.map((e) => [e.name, e.status])).toEqual([
      ["Metformin", "taken"],
      ["Telma", "skipped"],
    ]);
    expect([yesterday?.taken, yesterday?.skipped]).toEqual([1, 1]);
  });

  it("keeps a deleted medicine's past doses in the history", () => {
    const data = removeMedicine(createSampleData(NOW), "telma-40");
    expect(historyDays(data, NOW)[0]?.entries.some((e) => e.name === "Telma")).toBe(true);
  });

  it("shows a deleted medicine logged today in recentHistoryDays and excludes 3 days ago", () => {
    let data = createSampleData(NOW);
    data = takeDose(data, "telma-40", "08:00", "2026-12-21");
    data = removeMedicine(data, "telma-40");

    const recent = recentHistoryDays(data, NOW);
    expect(recent.map((d) => d.label)).toEqual(["Today", "Yesterday", "2 Days Ago"]);
    expect(recent.map((d) => d.date)).toEqual(["2026-12-21", "2026-12-20", "2026-12-19"]);
    expect(recent[0]?.entries.some((e) => e.name === "Telma" && e.status === "taken")).toBe(true);
    expect(recent.some((d) => d.date === "2026-12-18")).toBe(false);
  });
});
