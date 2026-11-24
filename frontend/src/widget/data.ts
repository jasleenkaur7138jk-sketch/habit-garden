// Builds the widget's data straight from on-device records (works headless, app closed, offline).
import { todayKey, formatTime } from "@/src/data/dates";
import { buildIndex, habitStats, isScheduled, migrate, Species, speciesLabel, stageName } from "@/src/data/model";
import { storage } from "@/src/utils/storage";

export interface WidgetData {
  habits: { id: string; name: string; time: string; done: boolean }[];
  completed: number;
  scheduled: number;
  featured: { name: string; species: Species; stage: number; drooping: boolean; label: string } | null;
  hasHabits: boolean;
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
