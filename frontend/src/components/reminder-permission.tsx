import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Linking, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, useStyles } from "@/src/components/ui";
import { getPermission, remindersSupported, requestPermission } from "@/src/data/reminders";
import { useApp } from "@/src/data/store";
import { spacing } from "@/src/theme";

type Mode = "explain" | "blocked" | "unsupported";
const Ctx = createContext<{ ensure: () => Promise<boolean> }>({ ensure: async () => false });
export const useReminderPermission = () => useContext(Ctx);

// Asks for notification permission only after the user turns reminders on,
// explains why first, and never re-prompts once the OS says it can't ask again.
export function ReminderPermissionProvider({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useApp();
  const [mode, setMode] = useState<Mode | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const finish = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setMode(null);
  };

  const ensure = useCallback(async () => {
    if (!remindersSupported) {
      setMode("unsupported");
      return new Promise<boolean>((r) => (resolver.current = r));
    }
    const p = await getPermission();
    if (p.status === "granted") return true;
    setMode(p.canAskAgain && !(settings.permissionAsked && p.status === "denied") ? "explain" : "blocked");
    return new Promise<boolean>((r) => (resolver.current = r));
  }, [settings.permissionAsked]);

  const allow = async () => {
    const p = await requestPermission();
    await updateSettings({ permissionAsked: true });
    if (p.status === "granted") finish(true);
    else setMode("blocked");
  };

  const copy = {
    explain: ["Gentle reminders", "Habit Bloom can send a quiet nudge at the time you choose, even when the app is closed. Reminders are scheduled on this device only."],
    blocked: ["Notifications are off", "Notifications are blocked for Habit Bloom. You can turn them on in your phone's settings. Your habits keep working without reminders."],
    unsupported: ["Not available in the preview", "Reminders use your phone's notification system. They work in the installed Android app, not in this browser preview."],
  } as const;

  return (
    <Ctx.Provider value={{ ensure }}>
      {children}
      <Modal visible={!!mode} transparent animationType="fade" onRequestClose={() => finish(false)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => finish(false)} accessibilityLabel="Dismiss" />
        {mode && (
          <View testID="reminder-permission-sheet" style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <Text style={styles.sheetTitle}>{copy[mode][0]}</Text>
            <Text style={styles.sheetMsg}>{copy[mode][1]}</Text>
            <View style={styles.row}>
              <Button testID="reminder-permission-cancel" label="Not now" variant="secondary" onPress={() => finish(false)} style={{ flex: 1 }} />
              {mode === "explain" && <Button testID="reminder-permission-allow" label="Allow" onPress={allow} style={{ flex: 1 }} />}
              {mode === "blocked" && (
                <Button testID="reminder-permission-open-settings" label="Open Settings" onPress={() => { Linking.openSettings(); finish(false); }} style={{ flex: 1 }} />
              )}
            </View>
          </View>
        )}
      </Modal>
    </Ctx.Provider>
  );
}
