import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { mergeMedicine, removeMedicine, roundQty, skipDose, takeDose, todayKey, undoDose } from "./calc";
import { createSampleData, withSampleHistory } from "./sample-data";
import type { MedManData, Medicine } from "./types";

const STORAGE_KEY = "medman:v1";

function load(): MedManData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MedManData>;
      if (Array.isArray(parsed.medicines)) {
        const data: MedManData = {
          medicines: parsed.medicines,
          doseLog: parsed.doseLog ?? {},
          deducted: parsed.deducted ?? {},
          doseNames: parsed.doseNames ?? {},
        };
        if (parsed.doseNames) return data;
        const seeded = withSampleHistory(data);
        save(seeded);
        return seeded;
      }
    }
  } catch {
    // fall through to sample data
  }
  const seed = createSampleData();
  save(seed);
  return seed;
}

function save(data: MedManData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage unavailable; keep working in memory
  }
}

type MedStore = {
  /** null until localStorage has been read in the browser */
  data: MedManData | null;
  takeDose: (medId: string, time: string) => void;
  skipDose: (medId: string, time: string) => void;
  undoDose: (medId: string, time: string) => void;
  /** Adds the medicine, or replaces the one with the same id. */
  saveMedicine: (medicine: Medicine) => void;
  deleteMedicine: (medId: string) => void;
  /** Adds `qty` to `intoId`'s stock and deletes `fromId`. */
  mergeMedicine: (fromId: string, intoId: string, qty: number) => void;
  togglePaused: (medId: string) => void;
  takeOne: (medId: string) => void;
  restock: (medId: string, qty: number) => void;
  resetDemoData: () => void;
};

const MedStoreContext = createContext<MedStore | null>(null);

export function MedStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<MedManData | null>(null);

  useEffect(() => {
    setData(load());
  }, []);

  const update = useCallback((fn: (prev: MedManData) => MedManData) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      save(next);
      return next;
    });
  }, []);

  const store = useMemo<MedStore>(
    () => ({
      data,
      takeDose: (medId, time) => update((prev) => takeDose(prev, medId, time, todayKey())),
      skipDose: (medId, time) => update((prev) => skipDose(prev, medId, time, todayKey())),
      undoDose: (medId, time) => update((prev) => undoDose(prev, medId, time, todayKey())),
      saveMedicine: (medicine) =>
        update((prev) => ({
          ...prev,
          medicines: prev.medicines.some((m) => m.id === medicine.id)
            ? prev.medicines.map((m) => (m.id === medicine.id ? medicine : m))
            : [...prev.medicines, medicine],
        })),
      deleteMedicine: (medId) => update((prev) => removeMedicine(prev, medId)),
      mergeMedicine: (fromId, intoId, qty) => update((prev) => mergeMedicine(prev, fromId, intoId, qty)),
      togglePaused: (medId) =>
        update((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) =>
            m.id === medId ? { ...m, status: m.status === "active" ? "paused" : "active" } : m,
          ),
        })),
      takeOne: (medId) =>
        update((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) =>
            m.id === medId ? { ...m, stock: Math.max(0, roundQty(m.stock - 1)) } : m,
          ),
        })),
      restock: (medId, qty) =>
        update((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) => (m.id === medId ? { ...m, stock: roundQty(m.stock + qty) } : m)),
        })),
      resetDemoData: () => {
        const seed = createSampleData();
        save(seed);
        setData(seed);
      },
    }),
    [data, update],
  );

  return <MedStoreContext.Provider value={store}>{children}</MedStoreContext.Provider>;
}

export function useMedStore(): MedStore {
  const store = useContext(MedStoreContext);
  if (!store) throw new Error("useMedStore must be used inside MedStoreProvider");
  return store;
}
