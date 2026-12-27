import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import {
  doseKey,
  mergeMedicine,
  removeMedicine,
  roundQty,
  skipDose,
  takeDose,
  todayKey,
  undoDose,
} from "./calc";
import {
  formatSupabaseError,
  notifyFamilyChanged,
  subscribeFamilyChanged,
  type LinkedHousehold,
} from "./family";
import { createSampleData, withSampleHistory } from "./sample-data";
import {
  deleteDoseLogRow,
  deleteMedicineRow,
  fetchUserSyncSnapshot,
  insertDoseLogRow,
  insertMedicineRow,
  seedSampleMedicinesForUser,
  updateMedicinePausedRow,
  updateMedicineRow,
  updateMedicineStockRow,
  type DoseLogMeta,
  type MemberSyncSnapshot,
} from "./sync";
import type { MedManData, Medicine } from "./types";

const STORAGE_KEY = "medman:v1";

function loadDemo(): MedManData {
  if (typeof window === "undefined") {
    return createSampleData();
  }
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
        saveDemo(seeded);
        return seeded;
      }
    }
  } catch {
    // fall through to sample data
  }
  const seed = createSampleData();
  saveDemo(seed);
  return seed;
}

function saveDemo(data: MedManData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage unavailable; keep working in memory
  }
}

type MedStore = {
  /** null until localStorage (Demo Mode) or Supabase (Signed-in Mode) has loaded */
  data: MedManData | null;
  /** true when signed in with Supabase Postgres instead of localStorage Demo Mode */
  isCloud: boolean;
  /** true while loading rows from Supabase */
  syncLoading: boolean;
  /** last Supabase sync error formatted via formatSupabaseError(), or null */
  syncError: string | null;
  /** linked Family Circles (signed-in mode only) */
  households: LinkedHousehold[];
  /** primary household_id applied to newly created medicines and dose_logs */
  activeHouseholdId: string | null;
  /** real medicines & recent dose logs for other household members */
  memberSnapshots: Record<string, MemberSyncSnapshot>;
  refreshSync: () => Promise<void>;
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
  addSampleMedicinesToAccount: () => Promise<{
    added: number;
    skipped: boolean;
    error: string | null;
  }>;
};

const MedStoreContext = createContext<MedStore | null>(null);

export function MedStoreProvider({ children }: { children: ReactNode }) {
  const { user, hydrated, loading: authLoading } = useAuth();
  const isCloud = Boolean(user && supabase);
  const userId = user?.id ?? null;

  const [demoData, setDemoData] = useState<MedManData | null>(null);

  const [cloudData, setCloudData] = useState<MedManData | null>(null);
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [households, setHouseholds] = useState<LinkedHousehold[]>([]);
  const [activeHouseholdId, setActiveHouseholdId] = useState<string | null>(null);
  const [memberSnapshots, setMemberSnapshots] = useState<Record<string, MemberSyncSnapshot>>({});

  const logMetaRef = useRef<Record<string, Record<string, DoseLogMeta>>>({});
  const activeUserRef = useRef<string | null>(userId);
  const cloudUserIdRef = useRef<string | null>(null);
  const busyDoseKeysRef = useRef<Set<string>>(new Set());
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeUserRef.current = userId;
  }, [userId]);

  // Load Demo Mode localStorage ONLY when signed out.
  useEffect(() => {
    if (!hydrated || authLoading) return;
    if (!isCloud) {
      setDemoData(loadDemo());
    }
  }, [hydrated, authLoading, isCloud]);

  // Clear cloud state immediately whenever userId changes or user signs out
  // so Account A's data never flashes on Account B's screen.
  const clearCloudState = useCallback(() => {
    setCloudData(null);
    setCloudUserId(null);
    cloudUserIdRef.current = null;
    setHouseholds([]);
    setActiveHouseholdId(null);
    setMemberSnapshots({});
    setSyncError(null);
    logMetaRef.current = {};
    busyDoseKeysRef.current.clear();
  }, []);

  const refreshSync = useCallback(async () => {
    if (!supabase || !userId) {
      clearCloudState();
      setSyncLoading(false);
      return;
    }

    const requestUserId = userId;
    if (cloudUserIdRef.current !== requestUserId) {
      setSyncLoading(true);
    }
    setSyncError(null);

    try {
      const snapshot = await fetchUserSyncSnapshot(supabase, requestUserId);
      // Discard stale response if user signed out or switched accounts mid-flight.
      if (activeUserRef.current !== requestUserId) return;

      cloudUserIdRef.current = requestUserId;
      setCloudData(snapshot.data);
      setCloudUserId(requestUserId);
      setHouseholds(snapshot.households);
      setActiveHouseholdId(snapshot.activeHouseholdId);
      setMemberSnapshots(snapshot.memberSnapshots);
      logMetaRef.current = snapshot.logMetaByDay;
    } catch (err) {
      if (activeUserRef.current !== requestUserId) return;
      const msg = formatSupabaseError(err, "Could not sync your medicines.");
      setSyncError(msg);
      toast.error(msg);
    } finally {
      if (activeUserRef.current === requestUserId) {
        setSyncLoading(false);
      }
    }
  }, [userId, clearCloudState]);

  // Switch accounts / initial cloud load.
  useEffect(() => {
    if (!hydrated || authLoading) return;

    if (!isCloud || !userId) {
      clearCloudState();
      setSyncLoading(false);
      return;
    }

    // Immediately wipe previous account's in-memory state before fetching the new one.
    clearCloudState();
    setSyncLoading(true);
    void refreshSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, authLoading, isCloud, userId]);

  // Realtime postgres_changes + visibilitychange/focus + Family Circle mutations.
  useEffect(() => {
    if (!isCloud || !supabase || !userId) return;
    if (typeof window === "undefined") return;

    const client = supabase;

    const scheduleRefresh = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void refreshSync();
      }, 150);
    };

    const channel = client
      .channel(`medman-sync-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "medicines" }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "dose_logs" }, scheduleRefresh)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "household_members" },
        scheduleRefresh,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "households" }, scheduleRefresh)
      .subscribe();

    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        scheduleRefresh();
      }
    };
    const onFocus = () => {
      scheduleRefresh();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    const unsubscribeFamily = subscribeFamilyChanged(() => {
      scheduleRefresh();
    });

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unsubscribeFamily();
      void client.removeChannel(channel);
    };
  }, [isCloud, userId, refreshSync]);

  // Demo Mode local updater (never touches cloud state).
  const updateDemo = useCallback((fn: (prev: MedManData) => MedManData) => {
    setDemoData((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      saveDemo(next);
      return next;
    });
  }, []);

  const reportMutationError = useCallback((err: unknown, fallback: string) => {
    const msg = formatSupabaseError(err, fallback);
    setSyncError(msg);
    toast.error(msg);
  }, []);

  const data = isCloud ? (cloudUserId === userId ? cloudData : null) : demoData;

  const takeDoseAction = useCallback(
    (medId: string, time: string) => {
      const day = todayKey();
      if (!isCloud) {
        updateDemo((prev) => takeDose(prev, medId, time, day));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const key = doseKey(medId, time);
      const flightKey = `${day}:${key}`;
      if (busyDoseKeysRef.current.has(flightKey)) return;

      const med = cloudData.medicines.find((m) => m.id === medId);
      if (!med || med.stock <= 0 || cloudData.doseLog[day]?.[key]) return;

      const used = Math.min(med.stock, med.doseQty);
      const nextStock = Math.max(0, roundQty(med.stock - used));

      busyDoseKeysRef.current.add(flightKey);
      const client = supabase;

      void (async () => {
        let insertedLogId: string | null = null;
        try {
          insertedLogId = await insertDoseLogRow(client, {
            userId,
            householdId: activeHouseholdId,
            medicineId: med.id,
            medicineName: med.name,
            strength: med.strength,
            doseDate: day,
            scheduledTime: time,
            status: "taken",
            takenAmount: used,
          });
          await updateMedicineStockRow(client, userId, med.id, nextStock);
          await refreshSync();
        } catch (err) {
          // Avoid leaving a dangling taken log if the stock update fails.
          if (insertedLogId) {
            await deleteDoseLogRow(client, userId, insertedLogId).catch(() => {});
          }
          reportMutationError(err, "Could not mark dose as taken.");
        } finally {
          busyDoseKeysRef.current.delete(flightKey);
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, activeHouseholdId, refreshSync, reportMutationError],
  );

  const skipDoseAction = useCallback(
    (medId: string, time: string) => {
      const day = todayKey();
      if (!isCloud) {
        updateDemo((prev) => skipDose(prev, medId, time, day));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const key = doseKey(medId, time);
      const flightKey = `${day}:${key}`;
      if (busyDoseKeysRef.current.has(flightKey)) return;

      const med = cloudData.medicines.find((m) => m.id === medId);
      if (!med || cloudData.doseLog[day]?.[key]) return;

      busyDoseKeysRef.current.add(flightKey);
      const client = supabase;

      void (async () => {
        try {
          await insertDoseLogRow(client, {
            userId,
            householdId: activeHouseholdId,
            medicineId: med.id,
            medicineName: med.name,
            strength: med.strength,
            doseDate: day,
            scheduledTime: time,
            status: "skipped",
            takenAmount: 0,
          });
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not mark dose as skipped.");
        } finally {
          busyDoseKeysRef.current.delete(flightKey);
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, activeHouseholdId, refreshSync, reportMutationError],
  );

  const undoDoseAction = useCallback(
    (medId: string, time: string) => {
      const day = todayKey();
      if (!isCloud) {
        updateDemo((prev) => undoDose(prev, medId, time, day));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const key = doseKey(medId, time);
      const flightKey = `${day}:${key}`;
      if (busyDoseKeysRef.current.has(flightKey)) return;

      const meta = logMetaRef.current[day]?.[key];
      if (!meta) return;

      const med = cloudData.medicines.find((m) => m.id === medId);
      busyDoseKeysRef.current.add(flightKey);
      const client = supabase;

      void (async () => {
        try {
          await deleteDoseLogRow(client, userId, meta.id);
          if (meta.status === "taken" && meta.takenAmount > 0 && med) {
            await updateMedicineStockRow(client, userId, med.id, roundQty(med.stock + meta.takenAmount));
          }
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not undo dose.");
        } finally {
          busyDoseKeysRef.current.delete(flightKey);
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, refreshSync, reportMutationError],
  );

  const saveMedicineAction = useCallback(
    (medicine: Medicine) => {
      if (!isCloud) {
        updateDemo((prev) => ({
          ...prev,
          medicines: prev.medicines.some((m) => m.id === medicine.id)
            ? prev.medicines.map((m) => (m.id === medicine.id ? medicine : m))
            : [...prev.medicines, medicine],
        }));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const isEdit = cloudData.medicines.some((m) => m.id === medicine.id);
      const client = supabase;

      void (async () => {
        try {
          if (isEdit) {
            await updateMedicineRow(client, userId, activeHouseholdId, medicine);
          } else {
            await insertMedicineRow(client, userId, activeHouseholdId, medicine);
          }
          await refreshSync();
        } catch (err) {
          reportMutationError(err, isEdit ? "Could not update medicine." : "Could not save medicine.");
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, activeHouseholdId, refreshSync, reportMutationError],
  );

  const deleteMedicineAction = useCallback(
    (medId: string) => {
      if (!isCloud) {
        updateDemo((prev) => removeMedicine(prev, medId));
        return;
      }
      if (!supabase || !userId) return;
      const client = supabase;

      void (async () => {
        try {
          await deleteMedicineRow(client, userId, medId);
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not delete medicine.");
        }
      })();
    },
    [isCloud, updateDemo, userId, refreshSync, reportMutationError],
  );

  const mergeMedicineAction = useCallback(
    (fromId: string, intoId: string, qty: number) => {
      if (!isCloud) {
        updateDemo((prev) => mergeMedicine(prev, fromId, intoId, qty));
        return;
      }
      if (!supabase || !userId || !cloudData) return;
      if (fromId === intoId) return;

      const target = cloudData.medicines.find((m) => m.id === intoId);
      if (!target) return;

      const nextStock = roundQty(Math.max(0, target.stock + qty));
      const client = supabase;

      void (async () => {
        try {
          await updateMedicineStockRow(client, userId, intoId, nextStock);
          await deleteMedicineRow(client, userId, fromId);
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not merge duplicate medicine.");
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, refreshSync, reportMutationError],
  );

  const togglePausedAction = useCallback(
    (medId: string) => {
      if (!isCloud) {
        updateDemo((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) =>
            m.id === medId ? { ...m, status: m.status === "active" ? "paused" : "active" } : m,
          ),
        }));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const med = cloudData.medicines.find((m) => m.id === medId);
      if (!med) return;
      const nextPaused = med.status === "active";
      const client = supabase;

      void (async () => {
        try {
          await updateMedicinePausedRow(client, userId, medId, nextPaused);
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not update medicine status.");
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, refreshSync, reportMutationError],
  );

  const takeOneAction = useCallback(
    (medId: string) => {
      if (!isCloud) {
        updateDemo((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) =>
            m.id === medId ? { ...m, stock: Math.max(0, roundQty(m.stock - 1)) } : m,
          ),
        }));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const med = cloudData.medicines.find((m) => m.id === medId);
      if (!med || med.stock <= 0) return;

      const nextStock = Math.max(0, roundQty(med.stock - 1));
      const client = supabase;

      void (async () => {
        try {
          await updateMedicineStockRow(client, userId, medId, nextStock);
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not deduct cabinet dose.");
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, refreshSync, reportMutationError],
  );

  const restockAction = useCallback(
    (medId: string, qty: number) => {
      if (!Number.isFinite(qty) || qty <= 0) return;

      if (!isCloud) {
        updateDemo((prev) => ({
          ...prev,
          medicines: prev.medicines.map((m) =>
            m.id === medId ? { ...m, stock: roundQty(m.stock + qty) } : m,
          ),
        }));
        return;
      }
      if (!supabase || !userId || !cloudData) return;

      const med = cloudData.medicines.find((m) => m.id === medId);
      if (!med) return;

      const nextStock = roundQty(Math.max(0, med.stock + qty));
      const client = supabase;

      void (async () => {
        try {
          await updateMedicineStockRow(client, userId, medId, nextStock);
          await refreshSync();
        } catch (err) {
          reportMutationError(err, "Could not restock medicine.");
        }
      })();
    },
    [isCloud, updateDemo, userId, cloudData, refreshSync, reportMutationError],
  );

  const resetDemoData = useCallback(() => {
    if (isCloud) return;
    const seed = createSampleData();
    saveDemo(seed);
    setDemoData(seed);
  }, [isCloud]);

  const addSampleMedicinesToAccount = useCallback(async () => {
    if (!supabase || !userId) {
      return { added: 0, skipped: false, error: "Sign in to add sample medicines to your account." };
    }
    try {
      const result = await seedSampleMedicinesForUser(supabase, userId, activeHouseholdId);
      if (!result.skipped) {
        await refreshSync();
        notifyFamilyChanged();
      }
      return { ...result, error: null };
    } catch (err) {
      const error = formatSupabaseError(err, "Could not add sample medicines.");
      return { added: 0, skipped: false, error };
    }
  }, [userId, activeHouseholdId, refreshSync]);

  const store = useMemo<MedStore>(
    () => ({
      data,
      isCloud,
      syncLoading,
      syncError,
      households,
      activeHouseholdId,
      memberSnapshots,
      refreshSync,
      takeDose: takeDoseAction,
      skipDose: skipDoseAction,
      undoDose: undoDoseAction,
      saveMedicine: saveMedicineAction,
      deleteMedicine: deleteMedicineAction,
      mergeMedicine: mergeMedicineAction,
      togglePaused: togglePausedAction,
      takeOne: takeOneAction,
      restock: restockAction,
      resetDemoData,
      addSampleMedicinesToAccount,
    }),
    [
      data,
      isCloud,
      syncLoading,
      syncError,
      households,
      activeHouseholdId,
      memberSnapshots,
      refreshSync,
      takeDoseAction,
      skipDoseAction,
      undoDoseAction,
      saveMedicineAction,
      deleteMedicineAction,
      mergeMedicineAction,
      togglePausedAction,
      takeOneAction,
      restockAction,
      resetDemoData,
      addSampleMedicinesToAccount,
    ],
  );

  return <MedStoreContext.Provider value={store}>{children}</MedStoreContext.Provider>;
}

export function useMedStore(): MedStore {
  const store = useContext(MedStoreContext);
  if (!store) throw new Error("useMedStore must be used inside MedStoreProvider");
  return store;
}
