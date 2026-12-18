import { describe, expect, it } from "vitest";
import { daysLeft, slotOf, stockLevel, todaysDoses } from "@/lib/medman/calc";
import { SAMPLE_MEDICINES } from "@/lib/medman/sample-data";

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
