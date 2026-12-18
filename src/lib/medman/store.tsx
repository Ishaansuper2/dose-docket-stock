import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { doseKey, todayKey } from "./calc";
import { createSampleData } from "./sample-data";
import type { DoseStatus, MedManData } from "./types";

const STORAGE_KEY = "medman:v1";

function load(): MedManData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MedManData>;
      if (Array.isArray(parsed.medicines)) {
        return { medicines: parsed.medicines, doseLog: parsed.doseLog ?? {} };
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
  setDoseStatus: (medId: string, time: string, status: DoseStatus) => void;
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
      setDoseStatus: (medId, time, status) =>
        update((prev) => {
          const day = todayKey();
          return {
            ...prev,
            doseLog: {
              ...prev.doseLog,
              [day]: { ...prev.doseLog[day], [doseKey(medId, time)]: status },
            },
          };
        }),
      takeOne: (medId) =>
        update((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) =>
            m.id === medId ? { ...m, stock: Math.max(0, m.stock - 1) } : m,
          ),
        })),
      restock: (medId, qty) =>
        update((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) => (m.id === medId ? { ...m, stock: m.stock + qty } : m)),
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
