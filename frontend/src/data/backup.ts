// Garden backup: one JSON file with every record, saved/shared by the user and restorable on any phone.
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import { isValidTime, todayKey } from "./dates";
import { cleanDecor, cleanLayout } from "./garden";
import { Db, migrate, Settings } from "./model";

export interface BackupFile {
  app: "HabitBloom";
  format: 1;
  exportedAt: string;
  db: Db;
  settings: Partial<Settings>;
}

export function buildBackup(db: Db, s: Settings): string {
  const file: BackupFile = {
    app: "HabitBloom",
    format: 1,
    exportedAt: new Date().toISOString(),
    db,
    settings: { theme: s.theme, hemisphere: s.hemisphere, favoriteSpecies: s.favoriteSpecies, reflectionDismissed: s.reflectionDismissed, userName: s.userName, gardenLayout: s.gardenLayout, gardenDecor: s.gardenDecor },
  };
  return JSON.stringify(file, null, 2);
}

export async function exportBackup(json: string) {
  const name = `habitbloom-backup-${todayKey()}.json`;
  if (Platform.OS === "web") {
    const doc = (globalThis as any).document;
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = doc.createElement("a");
    a.href = url;
    a.download = name;
    doc.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1000); // give Safari time to start the download
    return;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(json);
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing unavailable");
  await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Save your Habit Bloom backup", UTI: "public.json" });
}

// Returns null if the user cancels; throws if the file isn't a valid HabitBloom backup.
export async function pickBackup(): Promise<BackupFile | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/plain", "*/*"], copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const text = Platform.OS === "web"
    ? asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text()
    : await new File(asset.uri).text();
  const obj = JSON.parse(text);
  if (obj?.app !== "HabitBloom" || !obj.db || !isValidDb(obj.db) || isNaN(Date.parse(obj.exportedAt))) throw new Error("Not a valid HabitBloom backup");
  const settings = obj.settings && typeof obj.settings === "object" ? obj.settings : {};
  return { ...obj, db: migrate(obj.db), settings: { ...settings, gardenLayout: cleanLayout(settings.gardenLayout), gardenDecor: cleanDecor(settings.gardenDecor) } };
}

const str = (v: unknown) => typeof v === "string" && v.length > 0;
const dateKey = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const oneOf = (v: unknown, opts: string[]) => typeof v === "string" && opts.includes(v);

// Full structural check so a damaged file can never replace good records.
function isValidDb(db: any): boolean {
  const arrays = ["habits", "schedules", "statusPeriods", "completions"];
  if (!arrays.every((k) => Array.isArray(db[k]))) return false;
  const ids = new Set<string>();
  for (const h of db.habits) {
    if (!str(h?.id) || !str(h.name) || !dateKey(h.createdDate) || !isValidTime(h.targetTime) || !isValidTime(h.reminderTime)) return false;
    if (!oneOf(h.category, ["water", "mind", "study", "fitness"]) || !oneOf(h.plantSpecies, ["succulent", "sunflower", "bonsai", "lavender"])) return false;
    if (!oneOf(h.currentStatus, ["active", "paused", "archived"]) || typeof h.reminderEnabled !== "boolean") return false;
    ids.add(h.id);
  }
  for (const id of ids) {
    if (!db.schedules.some((s: any) => s?.habitId === id)) return false;
    if (!db.statusPeriods.some((p: any) => p?.habitId === id)) return false;
  }
  return (
    db.schedules.every((s: any) => ids.has(s?.habitId) && oneOf(s.frequency, ["daily", "weekdays"]) && dateKey(s.effectiveFrom) && (s.effectiveTo === null || dateKey(s.effectiveTo))) &&
    db.statusPeriods.every((p: any) => ids.has(p?.habitId) && oneOf(p.status, ["active", "paused", "archived"]) && dateKey(p.startDate) && (p.endDate === null || dateKey(p.endDate))) &&
    db.completions.every((c: any) => str(c?.id) && ids.has(c.habitId) && dateKey(c.localDate))
  );
}
