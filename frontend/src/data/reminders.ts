// Real OS local notifications via expo-notifications (work offline, fire when app is closed).
// Not available in the web preview.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { Habit, NotificationRef } from "./model";

export const remindersSupported = Platform.OS !== "web";
const CHANNEL = "habit-reminders";

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export type PermState = { status: "granted" | "denied" | "undetermined" | "unsupported"; canAskAgain: boolean };

export async function getPermission(): Promise<PermState> {
  if (!remindersSupported) return { status: "unsupported", canAskAgain: false };
  const p = await Notifications.getPermissionsAsync();
  return { status: p.status as PermState["status"], canAskAgain: p.canAskAgain };
}

export async function requestPermission(): Promise<PermState> {
  if (!remindersSupported) return { status: "unsupported", canAskAgain: false };
  if (Platform.OS === "android") await ensureChannel();
  const p = await Notifications.requestPermissionsAsync();
  return { status: p.status as PermState["status"], canAskAgain: p.canAskAgain };
}

async function ensureChannel() {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: "Habit reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

// Cancels every scheduled reminder and reschedules from current records.
// Deterministic identifiers + full resync prevent duplicates.
export async function syncReminders(habits: Habit[], globalEnabled: boolean): Promise<NotificationRef[]> {
  if (!remindersSupported) return [];
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!globalEnabled) return [];
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== "granted") return [];
    if (Platform.OS === "android") await ensureChannel();
    const refs: NotificationRef[] = [];
    for (const h of habits) {
      if (h.currentStatus !== "active" || !h.reminderEnabled) continue;
      const [hour, minute] = h.reminderTime.split(":").map(Number);
      const content = {
        title: "HabitBloom",
        body: `Time to tend your “${h.name}” habit.`,
        data: { habitId: h.id },
      };
      const ids: string[] = [];
      const freq = (h as Habit & { frequency?: string }).frequency;
      if (freq === "weekdays") {
        for (const weekday of [2, 3, 4, 5, 6]) {
          ids.push(
            await Notifications.scheduleNotificationAsync({
              identifier: `hb-${h.id}-${weekday}`,
              content,
              trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute, channelId: CHANNEL },
            }),
          );
        }
      } else {
        ids.push(
          await Notifications.scheduleNotificationAsync({
            identifier: `hb-${h.id}-daily`,
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
          }),
        );
      }
      refs.push({ habitId: h.id, notificationIds: ids });
    }
    return refs;
  } catch (e) {
    console.warn("Reminder sync failed", e);
    return [];
  }
}
