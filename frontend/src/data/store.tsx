import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useToast } from "@/src/components/toast";
import { setColorScheme } from "@/src/theme";
import { storage } from "@/src/utils/storage";

import { addDays, todayKey } from "./dates";
import {
  buildIndex, Category, Db, defaultSettings, emptyDb, Frequency, freqOn, Habit, HabitIdx, isScheduled, migrate, newId, Settings, Species, Status,
} from "./model";
import { Nudge, syncReminders } from "./reminders";
import { updateWidget } from "@/src/widget";

const DB_KEY = "habitbloom_db";
const SETTINGS_KEY = "habitbloom_settings";
const MISSING = "__missing__";

export interface HabitInput {
  name: string;
  category: Category;
  frequency: Frequency;
  targetTime: string;
  plantSpecies: Species;
  reminderEnabled: boolean;
  reminderTime: string;
}

type LoadStatus = "loading" | "ready" | "error";

interface AppCtx {
  status: LoadStatus;
  db: Db;
  idx: HabitIdx[];
  settings: Settings;
  today: string;
  retryLoad: () => void;
  addHabit: (input: HabitInput) => Promise<string | null>;
  updateHabit: (id: string, input: HabitInput) => Promise<boolean>;
  setStatus: (id: string, status: Status) => Promise<boolean>;
  deleteHabit: (id: string) => Promise<boolean>;
  toggleCompletion: (habitId: string, date: string) => Promise<boolean>;
  resetProgress: () => Promise<boolean>;
  deleteAll: () => Promise<boolean>;
  restoreBackup: (db: Db, patch: Partial<Settings>) => Promise<boolean>;
  updateSettings: (patch: Partial<Settings>) => Promise<boolean>;
}

const Ctx = createContext<AppCtx | null>(null);
export const useApp = () => useContext(Ctx)!;

const applyTheme = (s: Settings) => setColorScheme(s.theme === "system" ? null : s.theme);

// Close the open record and start a new one on `today` (keeps history intact).
function transition<T extends { habitId: string }>(
  list: T[], habitId: string, today: string, startKey: keyof T, endKey: keyof T, make: () => T, patch: Partial<T>,
): T[] {
  const open = list.find((x) => x.habitId === habitId && !x[endKey]);
  if (open && (open[startKey] as unknown as string) >= today) return list.map((x) => (x === open ? { ...x, ...patch } : x));
  const closed = list.map((x) => (x === open ? { ...x, [endKey]: addDays(today, -1) } : x));
  return [...closed, make()];
}

function useToday() {
  const [today, setToday] = useState(todayKey());
  useEffect(() => {
    const refresh = () => setToday(todayKey());
    const sub = AppState.addEventListener("change", (s) => s === "active" && refresh());
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    const t = setTimeout(refresh, next.getTime() - now.getTime());
    return () => {
      sub.remove();
      clearTimeout(t);
    };
  }, [today]);
  return today;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const today = useToday();
  const [status, setStatusState] = useState<LoadStatus>("loading");
  const [db, setDb] = useState<Db>(emptyDb());
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const dbRef = useRef(db);
  const settingsRef = useRef(settings);
  const statusRef = useRef<LoadStatus>("loading");
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const locks = useRef(new Set<string>());

  const syncQueue = useRef<Promise<unknown>>(Promise.resolve());

  // Serialized so overlapping runs can't leave stale notifications behind.
  const resync = useCallback((d: Db, s: Settings) => {
    syncQueue.current = syncQueue.current.then(async () => {
      const t = todayKey();
      const idxs = buildIndex(d);
      const habits = idxs.map((ix) => ({ ...ix.habit, frequency: freqOn(ix, t) }));
      // One gentle nudge per habit: the morning after its next pending scheduled day.
      // Completing that day re-runs this sync and cancels the nudge.
      const nudges: Nudge[] = [];
      if (s.nudgesEnabled) {
        for (const ix of idxs) {
          if (ix.habit.currentStatus !== "active") continue;
          let k = isScheduled(ix, t) && !ix.done.has(t) ? t : null;
          for (let i = 1; !k && i <= 7; i++) if (isScheduled(ix, addDays(t, i))) k = addDays(t, i);
          if (k) nudges.push({ date: addDays(k, 1), habit: ix.habit });
        }
      }
      await syncReminders(habits, s.remindersEnabled, nudges);
      await updateWidget();
    }).catch(() => {});
    return syncQueue.current;
  }, []);

  useEffect(() => {
    if (status === "ready") resync(db, settingsRef.current);
  }, [db, today, status, resync]);

  const load = useCallback(async () => {
    statusRef.current = "loading";
    setStatusState("loading");
    const raw = await storage.getItem(DB_KEY, MISSING);
    const rawS = await storage.getItem(SETTINGS_KEY, MISSING);
    try {
      const loaded = raw === MISSING || raw === null ? emptyDb() : migrate(JSON.parse(raw as string));
      const s = rawS === MISSING || rawS === null ? defaultSettings : { ...defaultSettings, ...JSON.parse(rawS as string) };
      dbRef.current = loaded;
      settingsRef.current = s;
      setDb(loaded);
      setSettings(s);
      applyTheme(s);
      statusRef.current = "ready";
      setStatusState("ready");
    } catch {
      // Never overwrite unreadable records: stay in error state and offer retry.
      statusRef.current = "error";
      setStatusState("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const mutate = useCallback(
    (fn: (d: Db) => Db, _sync = false) => {
      const run = queue.current.then(async () => {
        if (statusRef.current !== "ready") return false;
        const next = fn(dbRef.current);
        if (next === dbRef.current) return true;
        const ok = await storage.setItem(DB_KEY, JSON.stringify(next));
        if (!ok) {
          toast.show("Couldn't save on this device. Please try again.", "error");
          return false;
        }
        dbRef.current = next;
        setDb(next); // the [db] effect re-syncs reminders, nudges and the widget
        return true;
      });
      queue.current = run.catch(() => false);
      return run;
    },
    [toast],
  );

  const addHabit = useCallback(
    async (input: HabitInput) => {
      const t = todayKey();
      const now = new Date().toISOString();
      const id = newId();
      const { frequency, ...rest } = input;
      const habit: Habit = { ...rest, name: input.name.trim(), id, createdAt: now, createdDate: t, currentStatus: "active", updatedAt: now };
      const ok = await mutate(
        (d) => ({
          ...d,
          habits: [...d.habits, habit],
          schedules: [...d.schedules, { id: newId(), habitId: id, frequency, effectiveFrom: t, effectiveTo: null }],
          statusPeriods: [...d.statusPeriods, { id: newId(), habitId: id, status: "active", startDate: t, endDate: null }],
        }),
        true,
      );
      return ok ? id : null;
    },
    [mutate],
  );

  const updateHabit = useCallback(
    (id: string, input: HabitInput) => {
      const t = todayKey();
      const { frequency, ...rest } = input;
      return mutate((d) => {
        const ix = buildIndex(d).find((x) => x.habit.id === id);
        if (!ix) return d;
        let schedules = d.schedules;
        if (freqOn(ix, t) !== frequency) {
          schedules = transition(schedules, id, t, "effectiveFrom", "effectiveTo",
            () => ({ id: newId(), habitId: id, frequency, effectiveFrom: t, effectiveTo: null }), { frequency });
        }
        const habits = d.habits.map((h) => (h.id === id ? { ...h, ...rest, name: input.name.trim(), updatedAt: new Date().toISOString() } : h));
        return { ...d, habits, schedules };
      }, true);
    },
    [mutate],
  );

  const setStatus = useCallback(
    (id: string, s: Status) => {
      const t = todayKey();
      return mutate((d) => ({
        ...d,
        habits: d.habits.map((h) => (h.id === id ? { ...h, currentStatus: s, updatedAt: new Date().toISOString() } : h)),
        statusPeriods: transition(d.statusPeriods, id, t, "startDate", "endDate",
          () => ({ id: newId(), habitId: id, status: s, startDate: t, endDate: null }), { status: s }),
      }), true);
    },
    [mutate],
  );

  const deleteHabit = useCallback(
    (id: string) =>
      mutate((d) => ({
        ...d,
        habits: d.habits.filter((h) => h.id !== id),
        schedules: d.schedules.filter((x) => x.habitId !== id),
        statusPeriods: d.statusPeriods.filter((x) => x.habitId !== id),
        completions: d.completions.filter((x) => x.habitId !== id),
        notificationRefs: d.notificationRefs.filter((x) => x.habitId !== id),
      }), true),
    [mutate],
  );

  const toggleCompletion = useCallback(
    async (habitId: string, date: string) => {
      const key = `${habitId}|${date}`;
      if (locks.current.has(key)) return false;
      locks.current.add(key);
      try {
        return await mutate((d) => {
          if (date > todayKey()) return d; // never complete the future
          const ix = buildIndex(d).find((x) => x.habit.id === habitId);
          if (!ix || date < ix.habit.createdDate) return d;
          if (ix.done.has(date)) {
            return { ...d, completions: d.completions.filter((c) => !(c.habitId === habitId && c.localDate === date)) };
          }
          if (!isScheduled(ix, date)) return d;
          return { ...d, completions: [...d.completions, { id: newId(), habitId, localDate: date, completedAt: new Date().toISOString() }] };
        });
      } finally {
        locks.current.delete(key);
      }
    },
    [mutate],
  );

  const resetProgress = useCallback(() => mutate((d) => ({ ...d, completions: [] })), [mutate]);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settingsRef.current, ...patch };
      const ok = await storage.setItem(SETTINGS_KEY, JSON.stringify(next));
      if (!ok) {
        toast.show("Couldn't save your setting. Please try again.", "error");
        return false;
      }
      settingsRef.current = next;
      setSettings(next);
      applyTheme(next);
      if (patch.remindersEnabled !== undefined || patch.nudgesEnabled !== undefined) resync(dbRef.current, next);
      return true;
    },
    [resync, toast],
  );

  const deleteAll = useCallback(() => {
    // Runs inside the write queue so an in-flight toggle can't resurrect old data.
    const run = queue.current.then(async () => {
      const ok = (await storage.setItem(DB_KEY, JSON.stringify(emptyDb()))) && (await storage.setItem(SETTINGS_KEY, JSON.stringify(defaultSettings)));
      if (!ok) {
        toast.show("Couldn't delete local data. Please try again.", "error");
        return false;
      }
      dbRef.current = emptyDb();
      settingsRef.current = defaultSettings;
      setDb(dbRef.current);
      setSettings(defaultSettings);
      applyTheme(defaultSettings);
      await syncReminders([], false);
      return true;
    });
    queue.current = run.catch(() => false);
    return run;
  }, [toast]);

  const restoreBackup = useCallback((next: Db, patch: Partial<Settings>) => {
    // Replaces everything on this device. Reminders start off (permission is per phone); badges are re-seeded quietly.
    const run = queue.current.then(async () => {
      const s: Settings = { ...defaultSettings, ...patch, onboardingCompleted: true, remindersEnabled: false, badgesSeen: [], badgesInitialized: false, permissionAsked: settingsRef.current.permissionAsked };
      const ok = (await storage.setItem(DB_KEY, JSON.stringify(next))) && (await storage.setItem(SETTINGS_KEY, JSON.stringify(s)));
      if (!ok) {
        toast.show("Couldn't restore the backup on this device. Please try again.", "error");
        return false;
      }
      dbRef.current = next;
      settingsRef.current = s;
      setDb(next);
      setSettings(s);
      applyTheme(s);
      await syncReminders([], false);
      return true;
    });
    queue.current = run.catch(() => false);
    return run;
  }, [toast]);

  const idx = useMemo(() => buildIndex(db), [db]);

  const value = useMemo(
    () => ({ status, db, idx, settings, today, retryLoad: load, addHabit, updateHabit, setStatus, deleteHabit, toggleCompletion, resetProgress, deleteAll, restoreBackup, updateSettings }),
    [status, db, idx, settings, today, load, addHabit, updateHabit, setStatus, deleteHabit, toggleCompletion, resetProgress, deleteAll, restoreBackup, updateSettings],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
