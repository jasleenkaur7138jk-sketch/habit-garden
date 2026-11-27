// Real OS local notifications via expo-notifications (work offline, fire when app is closed).
// Not available in the web preview.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { speciesLabel, type Habit, type NotificationRef, type Nudge } from "./model";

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
export async function syncReminders(habits: Habit[], globalEnabled: boolean, nudges: Nudge[] = [], userName = ""): Promise<NotificationRef[]> {
  const name = typeof userName === "string" ? userName.trim() : "";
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
        title: "Habit Bloom",
        body: name ? `Hi ${name}, time to tend your “${h.name}” habit.` : `Time to tend your “${h.name}” habit.`,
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
    // Missed-day nudges: one encouraging note per morning, grouped across habits, never in the past.
    const byDate = new Map<string, Habit[]>();
    for (const n of nudges) byDate.set(n.date, [...(byDate.get(n.date) ?? []), n.habit]);
    for (const [date, hs] of byDate) {
      const [y, m, d] = date.split("-").map(Number);
      const when = new Date(y, m - 1, d, 9, 0, 0);
      if (when.getTime() <= Date.now()) continue;
      const one = hs.length === 1 ? hs[0] : null;
      await Notifications.scheduleNotificationAsync({
        identifier: `hb-nudge-${date}`,
        content: {
          title: one
            ? `${name ? `${name}, your` : "Your"} ${speciesLabel(one.plantSpecies).toLowerCase()} needs your help`
            : `${name ? `${name}, ${hs.length}` : `${hs.length}`} plants need your help`,
          body: one
            ? `“${one.name}” was missed yesterday and its plant is drooping. Keep going${name ? `, ${name}` : ""}, you can do this! One small step today perks it right back up.`
            : `A few habits were missed yesterday and their plants are drooping. Keep going${name ? `, ${name}` : ""}, you can do this! One small step today perks them right back up.`,
          data: one ? { habitId: one.id } : {},
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
      });
    }
    return refs;
  } catch (e) {
    console.warn("Reminder sync failed", e);
    return [];
  }
}
