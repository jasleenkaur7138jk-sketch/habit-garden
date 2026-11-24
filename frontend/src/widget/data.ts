// Builds the widget's data straight from on-device records (works headless, app closed, offline).
import { todayKey, formatTime } from "@/src/data/dates";
import { buildIndex, Db, defaultSettings, habitStats, isScheduled, migrate, Settings, Species, speciesLabel, stageName } from "@/src/data/model";
import { syncNotifications, toggleInDb } from "@/src/data/sync";
import { storage } from "@/src/utils/storage";

export interface WidgetData {
  habits: { id: string; name: string; time: string; done: boolean }[];
  completed: number;
  scheduled: number;
  featured: { name: string; species: Species; stage: number; drooping: boolean; label: string } | null;
  hasHabits: boolean;
}

// Tick/untick a habit for today straight from the home-screen widget (headless, app closed, offline).
export async function toggleFromWidget(habitId: string) {
  const raw = await storage.getItem("habitbloom_db", null);
  const rawS = await storage.getItem("habitbloom_settings", null);
  if (typeof raw !== "string") return;
  let db: Db;
  try {
    db = migrate(JSON.parse(raw));
  } catch {
    return; // unreadable records: never overwrite
  }
  const next = toggleInDb(db, habitId, todayKey());
  if (next === db) return;
  if (!(await storage.setItem("habitbloom_db", JSON.stringify(next)))) return;
  let settings: Settings = defaultSettings;
  try {
    if (typeof rawS === "string") settings = { ...defaultSettings, ...JSON.parse(rawS) };
  } catch {}
  await syncNotifications(next, settings); // cancels today's missed-day nudge when ticked
}

export async function loadWidgetData(): Promise<WidgetData | null> {
  const raw = await storage.getItem("habitbloom_db", null);
  try {
    const db = raw ? migrate(JSON.parse(raw as string)) : migrate({ habits: [] });
    const today = todayKey();
    const idx = buildIndex(db);
    const sched = idx.filter((ix) => isScheduled(ix, today)).sort((a, b) => a.habit.targetTime.localeCompare(b.habit.targetTime));
    const active = idx.filter((ix) => ix.habit.currentStatus === "active");
    const f = sched.find((ix) => !ix.done.has(today)) ?? sched[0] ?? active[0];
    const fs = f ? habitStats(f, today) : null;
    return {
      habits: sched.map((ix) => ({ id: ix.habit.id, name: ix.habit.name, time: formatTime(ix.habit.targetTime), done: ix.done.has(today) })),
      completed: sched.filter((ix) => ix.done.has(today)).length,
      scheduled: sched.length,
      featured: f && fs ? { name: f.habit.name, species: f.habit.plantSpecies, stage: fs.stage, drooping: fs.drooping, label: `${speciesLabel(f.habit.plantSpecies)} · ${stageName(fs.stage, f.habit.plantSpecies)}` } : null,
      hasHabits: idx.length > 0,
    };
  } catch {
    return null; // unreadable records: the widget says so instead of guessing
  }
}
