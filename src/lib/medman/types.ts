export type FoodTiming = "Before Food" | "After Food" | "Any Time";

export type Course =
  | { kind: "ongoing" }
  | { kind: "fixed"; totalDays: number; daysLeft: number }
  | { kind: "asNeeded" };

export type Medicine = {
  id: string;
  name: string;
  strength: string;
  type: string;
  /** "active" = scheduled routine, "cabinet" = Home Cabinet (SOS) */
  category: "active" | "cabinet";
  status: "active" | "paused";
  doseQty: number;
  unit: string;
  /** 24h "HH:mm" times */
  times: string[];
  food: FoodTiming;
  course: Course;
  stock: number;
  /** "YYYY-MM" */
  expiry: string;
};

export type DoseStatus = "taken" | "skipped";

/** date (YYYY-MM-DD) -> "<medId>@<HH:mm>" -> status */
export type DoseLog = Record<string, Record<string, DoseStatus>>;

/** date -> dose key -> amount taken out of stock by "Take", so Undo can put back exactly that */
export type DeductedLog = Record<string, Record<string, number>>;

export type MedManData = {
  medicines: Medicine[];
  doseLog: DoseLog;
  deducted: DeductedLog;
  /** Names of deleted medicines (by id), so past doses still show in Dose History. */
  doseNames: Record<string, { name: string; strength: string }>;
};
