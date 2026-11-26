import { addDays, isWeekday } from "./dates";
import type { Decor, Layout } from "./garden";

export type Category = "water" | "mind" | "study" | "fitness";
export type Species = "succulent" | "sunflower" | "bonsai" | "lavender";
export type Frequency = "daily" | "weekdays";
export type Status = "active" | "paused" | "archived";

export interface Habit {
  id: string;
  name: string;
  category: Category;
  plantSpecies: Species;
  createdAt: string;
  createdDate: string;
  currentStatus: Status;
  targetTime: string;
  reminderEnabled: boolean;
  reminderTime: string;
  updatedAt: string;
}
export interface HabitSchedule { id: string; habitId: string; frequency: Frequency; effectiveFrom: string; effectiveTo: string | null }
export interface HabitStatusPeriod { id: string; habitId: string; status: Status; startDate: string; endDate: string | null }
export interface HabitCompletion { id: string; habitId: string; localDate: string; completedAt: string }
export interface NotificationRef { habitId: string; notificationIds: string[] }

export interface Nudge { date: string; habit: Habit }

export interface Db {
  version: number;
  habits: Habit[];
  schedules: HabitSchedule[];
  statusPeriods: HabitStatusPeriod[];
  completions: HabitCompletion[];
  notificationRefs: NotificationRef[];
}
export interface Settings {
  theme: "system" | "light" | "dark";
  remindersEnabled: boolean;
  onboardingCompleted: boolean;
  permissionAsked: boolean;
  reflectionDismissed: string | null;
  hemisphere: "north" | "south";
  favoriteSpecies: Species;
  badgesSeen: string[];
  badgesInitialized: boolean;
  nudgesEnabled: boolean;
  userName: string;
  gardenLayout: Layout;
  gardenDecor: Decor[];
  badgeCatalog: number;
}

export const DB_VERSION = 1;
export const emptyDb = (): Db => ({ version: DB_VERSION, habits: [], schedules: [], statusPeriods: [], completions: [], notificationRefs: [] });
export const defaultSettings: Settings = { theme: "system", remindersEnabled: false, onboardingCompleted: false, permissionAsked: false, reflectionDismissed: null, hemisphere: "north", favoriteSpecies: "succulent", badgesSeen: [], badgesInitialized: false, nudgesEnabled: true, userName: "", gardenLayout: {}, gardenDecor: [], badgeCatalog: 1 };

// Versioned migrations: add a case per future schema bump so records survive app updates.
export function migrate(raw: any): Db {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.habits)) throw new Error("Unreadable data");
  const db: Db = { ...emptyDb(), ...raw };
  // if (db.version < 2) { ...transform...; db.version = 2; }
  db.version = DB_VERSION;
  return db;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

export const CATEGORIES: { key: Category; label: string; icon: string }[] = [
  { key: "water", label: "Water", icon: "droplet" },
  { key: "mind", label: "Mind", icon: "wind" },
  { key: "study", label: "Study", icon: "book-open" },
  { key: "fitness", label: "Fitness", icon: "activity" },
];
export const SPECIES: { key: Species; label: string }[] = [
  { key: "succulent", label: "Succulent" },
  { key: "sunflower", label: "Sunflower" },
  { key: "bonsai", label: "Bonsai" },
  { key: "lavender", label: "Lavender" },
];
export const categoryOf = (c: Category) => CATEGORIES.find((x) => x.key === c)!;
export const speciesLabel = (s: Species) => SPECIES.find((x) => x.key === s)!.label;

const THRESHOLDS = [0, 1, 4, 8, 15];
export const stageFor = (total: number) => (total >= 15 ? 4 : total >= 8 ? 3 : total >= 4 ? 2 : total >= 1 ? 1 : 0);
export const stageName = (stage: number, species: Species) =>
  ["Seed", "Sprout", "Growing", "Budding", species === "succulent" || species === "bonsai" ? "Fully grown" : "In bloom"][stage];

// ---- Derived data (everything comes from the stored records) ----
export interface HabitIdx {
  habit: Habit;
  schedules: HabitSchedule[];
  periods: HabitStatusPeriod[];
  done: Set<string>;
}

export function buildIndex(db: Db): HabitIdx[] {
  return db.habits.map((habit) => ({
    habit,
    schedules: db.schedules.filter((s) => s.habitId === habit.id).sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom)),
    periods: db.statusPeriods.filter((p) => p.habitId === habit.id).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    done: new Set(db.completions.filter((c) => c.habitId === habit.id).map((c) => c.localDate)),
  }));
}

export function freqOn(ix: HabitIdx, date: string): Frequency {
  const s = ix.schedules.find((x) => x.effectiveFrom <= date && (!x.effectiveTo || date <= x.effectiveTo));
  return (s ?? ix.schedules[ix.schedules.length - 1])?.frequency ?? "daily";
}
export function statusOn(ix: HabitIdx, date: string): Status {
  const p = ix.periods.find((x) => x.startDate <= date && (!x.endDate || date <= x.endDate));
  return (p ?? ix.periods[ix.periods.length - 1])?.status ?? ix.habit.currentStatus;
}
export function isScheduled(ix: HabitIdx, date: string) {
  if (date < ix.habit.createdDate) return false;
  if (statusOn(ix, date) !== "active") return false;
  return freqOn(ix, date) === "daily" || isWeekday(date);
}

export interface HabitStats {
  total: number;
  stage: number;
  remaining: number;
  current: number;
  longest: number;
  drooping: boolean;
}

export function habitStats(ix: HabitIdx, today: string): HabitStats {
  const total = ix.done.size;
  const stage = stageFor(total);
  const remaining = stage >= 4 ? 0 : THRESHOLDS[stage + 1] - total;
  let run = 0;
  let longest = 0;
  for (let k = ix.habit.createdDate; k <= today; k = addDays(k, 1)) {
    if (!isScheduled(ix, k)) continue;
    if (ix.done.has(k)) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (k !== today) run = 0; // unfinished today doesn't break the streak yet
  }
  let drooping = false;
  if (ix.habit.currentStatus === "active" && !(isScheduled(ix, today) && ix.done.has(today))) {
    let k = addDays(today, -1);
    for (let i = 0; i < 14 && k >= ix.habit.createdDate; i++, k = addDays(k, -1)) {
      if (isScheduled(ix, k)) {
        drooping = !ix.done.has(k);
        break;
      }
    }
  }
  return { total, stage, remaining, current: run, longest, drooping };
}

export function dayStatus(idxs: HabitIdx[], date: string) {
  let scheduled = 0;
  let completed = 0;
  for (const ix of idxs) {
    if (!isScheduled(ix, date)) continue;
    scheduled += 1;
    if (ix.done.has(date)) completed += 1;
  }
  return { scheduled, completed };
}

export function rangeStats(idxs: HabitIdx[], start: string, end: string) {
  let scheduled = 0;
  let completed = 0;
  for (let k = start; k <= end; k = addDays(k, 1)) {
    const d = dayStatus(idxs, k);
    scheduled += d.scheduled;
    completed += d.completed;
  }
  return { scheduled, completed, rate: scheduled ? Math.round((completed / scheduled) * 100) : null };
}
