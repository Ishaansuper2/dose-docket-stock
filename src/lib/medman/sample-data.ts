import { dayKeyAgo, doseKey } from "./calc";
import type { DoseLog, DoseStatus, MedManData, Medicine } from "./types";

export const SAMPLE_MEDICINES: Medicine[] = [
  {
    id: "metformin-500",
    name: "Metformin",
    strength: "500mg",
    type: "Tablet",
    category: "active",
    status: "active",
    doseQty: 1,
    unit: "tab",
    times: ["08:00", "20:00"],
    food: "After Food",
    course: { kind: "ongoing" },
    stock: 14,
    expiry: "2027-08",
  },
  {
    id: "telma-40",
    name: "Telma",
    strength: "40mg",
    type: "Tablet",
    category: "active",
    status: "active",
    doseQty: 1,
    unit: "tab",
    times: ["08:00"],
    food: "Before Food",
    course: { kind: "ongoing" },
    stock: 2,
    expiry: "2027-04",
  },
  {
    id: "augmentin-625",
    name: "Augmentin",
    strength: "625mg",
    type: "Tablet",
    category: "active",
    status: "active",
    doseQty: 1,
    unit: "tab",
    times: ["09:00", "21:00"],
    food: "After Food",
    course: { kind: "fixed", totalDays: 5, daysLeft: 3 },
    stock: 6,
    expiry: "2027-01",
  },
  {
    id: "dolo-650",
    name: "Dolo",
    strength: "650mg",
    type: "Tablet",
    category: "cabinet",
    status: "active",
    doseQty: 1,
    unit: "tab",
    times: [],
    food: "After Food",
    course: { kind: "asNeeded" },
    stock: 12,
    expiry: "2027-11",
  },
];

type SampleDose = [medId: string, time: string, status: DoseStatus];

/** Yesterday, 2 days ago, 3 days ago. Augmentin's 5-day course began 2 days ago. */
const SAMPLE_HISTORY: SampleDose[][] = [
  [
    ["metformin-500", "08:00", "taken"],
    ["telma-40", "08:00", "taken"],
    ["augmentin-625", "09:00", "taken"],
    ["metformin-500", "20:00", "taken"],
    ["augmentin-625", "21:00", "skipped"],
  ],
  [
    ["metformin-500", "08:00", "taken"],
    ["telma-40", "08:00", "skipped"],
    ["augmentin-625", "09:00", "taken"],
    ["metformin-500", "20:00", "taken"],
    ["augmentin-625", "21:00", "taken"],
  ],
  [
    ["metformin-500", "08:00", "taken"],
    ["telma-40", "08:00", "taken"],
    ["metformin-500", "20:00", "taken"],
  ],
];

export function sampleHistory(now: Date = new Date()): DoseLog {
  return Object.fromEntries(
    SAMPLE_HISTORY.map((doses, i) => [
      dayKeyAgo(i + 1, now),
      Object.fromEntries(doses.map(([medId, time, status]) => [doseKey(medId, time), status])),
    ]),
  );
}

/** For data saved before Dose History existed: fill the past days that have nothing recorded. */
export function withSampleHistory(data: MedManData, now: Date = new Date()): MedManData {
  const ids = new Set(data.medicines.map((m) => m.id));
  const doseLog = { ...data.doseLog };
  for (const [day, entries] of Object.entries(sampleHistory(now))) {
    if (doseLog[day]) continue;
    doseLog[day] = Object.fromEntries(Object.entries(entries).filter(([key]) => ids.has(key.split("@")[0] ?? "")));
  }
  return { ...data, doseLog };
}

export function createSampleData(now: Date = new Date()): MedManData {
  return {
    medicines: SAMPLE_MEDICINES.map((m) => ({ ...m, times: [...m.times], course: { ...m.course } })),
    doseLog: sampleHistory(now),
    deducted: {},
    doseNames: {},
  };
}
