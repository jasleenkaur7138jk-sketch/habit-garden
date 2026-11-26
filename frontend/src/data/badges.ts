import { buildIndex, Db, dayStatus, HabitIdx, habitStats } from "./model";

export interface Badge {
  id: string;
  title: string;
  desc: string;
  icon: string;
  earned: boolean;
  value: number;
  target: number;
}

// Badges added in an app update (catalog 2) that a long-time user already qualifies for are marked seen quietly.
export const BADGE_CATALOG = 2;
export const CATALOG_2_BADGES = ["deep-roots", "full-garden", "sixty-days", "devoted"];

// Badges are always derived from real completion records, so undoing or resetting updates them honestly.
export function computeBadges(db: Db, idx: HabitIdx[], today: string): Badge[] {
  const days = new Set(db.completions.map((c) => c.localDate));
  const total = db.completions.length;
  const longest = Math.max(0, ...idx.map((ix) => habitStats(ix, today).longest));
  const mostGrown = Math.max(0, ...idx.map((ix) => ix.done.size));
  const bloomedSpecies = new Set(idx.filter((ix) => ix.done.size >= 15).map((ix) => ix.habit.plantSpecies)).size;
  const bloomedCount = idx.filter((ix) => ix.done.size >= 15).length;
  let perfect = 0;
  for (const d of days) {
    const s = dayStatus(idx, d);
    if (s.scheduled && s.completed === s.scheduled) perfect += 1;
  }
  const list: [string, string, string, string, number, number][] = [
    ["first-sprout", "First sprout", "Tend any habit for the first time", "sun", total, 1],
    ["perfect-day", "Perfect day", "Tend every scheduled habit in one day", "check-circle", perfect, 1],
    ["seven-days", "7 days tended", "Tend your garden on 7 different days", "calendar", days.size, 7],
    ["steady-roots", "Steady roots", "Reach a 7-day streak on one habit", "trending-up", longest, 7],
    ["first-bloom", "First full bloom", "Grow any plant to full bloom", "award", mostGrown, 15],
    ["thirty-days", "30 days tended", "Tend your garden on 30 different days", "sunrise", days.size, 30],
    ["botanist", "Botanist", "Bring all four species to full bloom", "feather", bloomedSpecies, 4],
    ["green-thumb", "Green thumb", "Record 100 completions", "heart", total, 100],
    ["deep-roots", "Deep roots", "Reach a 30-day streak on one habit", "anchor", longest, 30],
    ["full-garden", "Full garden", "Grow three plants to full bloom", "grid", bloomedCount, 3],
    ["sixty-days", "60 days tended", "Tend your garden on 60 different days", "star", days.size, 60],
    ["devoted", "Devoted gardener", "Record 200 completions", "gift", total, 200],
  ];
  return list.map(([id, title, desc, icon, value, target]) => ({ id, title, desc, icon, earned: value >= target, value: Math.min(value, target), target }));
}

// The local date a badge was first earned, replayed from completion records (badges only grow as records accumulate).
export function badgeEarnedDate(db: Db, today: string, id: string): string | null {
  const dates = [...new Set(db.completions.map((c) => c.localDate))].sort();
  const earnedBy = (d: string) => {
    const sub = { ...db, completions: db.completions.filter((c) => c.localDate <= d) };
    return !!computeBadges(sub, buildIndex(sub), today).find((b) => b.id === id)?.earned;
  };
  if (!dates.length || !earnedBy(dates[dates.length - 1])) return null;
  let lo = 0;
  let hi = dates.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (earnedBy(dates[mid])) hi = mid;
    else lo = mid + 1;
  }
  return dates[lo];
}
