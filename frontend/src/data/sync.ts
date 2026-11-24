// Pure helpers shared by the app and the headless Android widget task.
import { addDays, todayKey } from "./dates";
import { buildIndex, Db, freqOn, isScheduled, newId, Nudge, Settings } from "./model";
import { syncReminders } from "./reminders";

// One completion per habit per local date; never in the future, before creation, or on unscheduled days.
export function toggleInDb(d: Db, habitId: string, date: string): Db {
  if (date > todayKey()) return d;
  const ix = buildIndex(d).find((x) => x.habit.id === habitId);
  if (!ix || date < ix.habit.createdDate) return d;
  if (ix.done.has(date)) {
    return { ...d, completions: d.completions.filter((c) => !(c.habitId === habitId && c.localDate === date)) };
  }
  if (!isScheduled(ix, date)) return d;
  return { ...d, completions: [...d.completions, { id: newId(), habitId, localDate: date, completedAt: new Date().toISOString() }] };
}

// Reschedules reminders + missed-day nudges from records. One nudge per habit: the morning after its
// next pending scheduled day; completing that day re-runs this and cancels it.
export async function syncNotifications(d: Db, s: Settings) {
  const t = todayKey();
  const idxs = buildIndex(d);
  const habits = idxs.map((ix) => ({ ...ix.habit, frequency: freqOn(ix, t) }));
  const nudges: Nudge[] = [];
  if (s.nudgesEnabled) {
    for (const ix of idxs) {
      if (ix.habit.currentStatus !== "active") continue;
      let k = isScheduled(ix, t) && !ix.done.has(t) ? t : null;
      for (let i = 1; !k && i <= 7; i++) if (isScheduled(ix, addDays(t, i))) k = addDays(t, i);
      if (k) nudges.push({ date: addDays(k, 1), habit: ix.habit });
    }
  }
  await syncReminders(habits, s.remindersEnabled, nudges, s.userName);
}
