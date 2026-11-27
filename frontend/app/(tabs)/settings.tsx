import Feather from "@react-native-vector-icons/feather";
import Constants from "expo-constants";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useReminderPermission } from "@/src/components/reminder-permission";
import { useToast } from "@/src/components/toast";
import { Chip, ConfirmSheet, Toggle } from "@/src/components/ui";
import { BackupFile, buildBackup, exportBackup, pickBackup } from "@/src/data/backup";
import { formatLong, toKey } from "@/src/data/dates";
import { getPermission, PermState } from "@/src/data/reminders";
import { useApp } from "@/src/data/store";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function SettingsScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { settings, updateSettings, resetProgress, deleteAll, restoreBackup, db } = useApp();
  const { ensure } = useReminderPermission();
  const [perm, setPerm] = useState<PermState | null>(null);
  const [sheet, setSheet] = useState<"reset" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [nameDraft, setNameDraft] = useState(settings.userName);
  useEffect(() => setNameDraft(settings.userName), [settings.userName]);
  const saveName = () => {
    const clean = nameDraft.trim().replace(/\s+/g, " ").slice(0, 40);
    if (clean !== settings.userName) updateSettings({ userName: clean });
  };
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  const doExport = async () => {
    try {
      await exportBackup(buildBackup(db, settings));
      toast.show("Backup file ready. Keep it somewhere safe, like your Drive or email.");
    } catch {
      toast.show("Couldn't create the backup file. Please try again.", "error");
    }
  };
  const doPick = async () => {
    try {
      const b = await pickBackup();
      if (b) setPending(b);
    } catch {
      toast.show("That file isn't a Habit Bloom backup, or it couldn't be read.", "error");
    }
  };

  useFocusEffect(useCallback(() => { getPermission().then(setPerm); }, []));

  const toggleReminders = async (on: boolean) => {
    if (on) {
      const ok = await ensure();
      setPerm(await getPermission());
      if (!ok) return;
    }
    if (await updateSettings({ remindersEnabled: on })) toast.show(on ? "Reminders on" : "Reminders off. Scheduled reminders cancelled.");
  };

  const permLabel = !perm ? "Checking…" : perm.status === "granted" ? "Allowed" : perm.status === "unsupported" ? "Not available in web preview" : perm.status === "denied" ? "Blocked" : "Not asked yet";

  const Row = ({ icon, title, sub, right, onPress, testID, danger }: { icon: string; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; testID: string; danger?: boolean }) => (
    <Pressable testID={testID} disabled={!onPress} onPress={onPress} style={styles.row} accessibilityRole={onPress ? "button" : undefined}>
      <View style={[styles.iconBox, danger && { backgroundColor: colors.error }]}>
        <Feather name={icon as any} size={18} color={danger ? colors.onError : colors.onBrandTertiary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: colors.error }]}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {right}
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>Settings</Text>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: bottomChrome + spacing.xl }]}>
        <Text style={styles.section}>About you</Text>
        <View style={styles.card}>
          <TextInput testID="settings-name-input" value={nameDraft} onChangeText={setNameDraft} placeholder="Your first name" placeholderTextColor={colors.muted}
            maxLength={40} autoCapitalize="words" returnKeyType="done" accessibilityLabel="Your name" style={styles.nameInput}
            onEndEditing={saveName} onSubmitEditing={saveName} onBlur={saveName} />
        </View>

        <Text style={styles.section}>Appearance</Text>
        <View style={styles.card}>
          <View style={styles.chips}>
            {(["system", "light", "dark"] as const).map((t) => (
              <Chip key={t} testID={`theme-${t}`} label={t === "system" ? "System" : t === "light" ? "Light" : "Dark"} selected={settings.theme === t} onPress={() => updateSettings({ theme: t })} />
            ))}
          </View>
        </View>

        <Text style={styles.section}>Seasons</Text>
        <View style={styles.card}>
          <Text style={[styles.rowSub, { paddingHorizontal: spacing.sm, paddingTop: spacing.sm }]}>Your garden&apos;s backdrop follows the seasons where you live.</Text>
          <View style={styles.chips}>
            <Chip testID="hemisphere-north" label="Northern hemisphere" selected={settings.hemisphere !== "south"} onPress={() => updateSettings({ hemisphere: "north" })} />
            <Chip testID="hemisphere-south" label="Southern" selected={settings.hemisphere === "south"} onPress={() => updateSettings({ hemisphere: "south" })} />
          </View>
        </View>

        <Text style={styles.section}>Reminders</Text>
        <View style={styles.card}>
          <Row testID="settings-reminders-row" icon="bell" title="Habit reminders" sub="Local notifications at each habit's reminder time"
            right={<Toggle testID="settings-reminders-switch" accessibilityLabel="Enable habit reminders" value={settings.remindersEnabled} onValueChange={toggleReminders} />} />
          <Row testID="settings-nudges-row" icon="heart" title="Missed-day nudges"
            sub={settings.remindersEnabled ? "A kind note the morning after a missed day, so your plant can bounce back" : "Turn on habit reminders to receive these"}
            right={<Toggle testID="settings-nudges-switch" accessibilityLabel="Missed-day nudges" value={settings.nudgesEnabled} disabled={!settings.remindersEnabled}
              onValueChange={(v) => updateSettings({ nudgesEnabled: v })} />} />
          <Row testID="settings-permission-row" icon="shield" title="Notification permission" sub={permLabel}
            onPress={perm?.status === "denied" ? () => Linking.openSettings() : undefined}
            right={perm?.status === "denied" ? <Text style={styles.link}>Open Settings</Text> : null} />
        </View>

        <Text style={styles.section}>Your data</Text>
        <View style={styles.card}>
          <Row testID="settings-storage-info" icon="smartphone" title="Saved only on this device"
            sub="Habit Bloom has no account and no cloud sync. Clearing app storage or uninstalling the app may permanently remove your habits and history." />
          <Row testID="settings-backup-export" icon="download" title="Back up garden" sub="Save a file with all your habits, plants and history" onPress={doExport} />
          <Row testID="settings-backup-import" icon="upload" title="Restore from backup" sub="Bring your garden back from a backup file, e.g. on a new phone" onPress={doPick} />
          <Row testID="settings-reset-progress" icon="rotate-ccw" title="Reset progress" sub="Keep your habits, remove all completion records" onPress={() => setSheet("reset")} />
          <Row testID="settings-delete-all" icon="trash-2" title="Delete all local data" sub="Remove habits, history, settings and reminders" danger onPress={() => setSheet("delete")} />
        </View>

        <View style={styles.about} testID="settings-about">
          <Text style={styles.appName}>Habit Bloom</Text>
          <Text style={styles.rowSub}>Version {Constants.expoConfig?.version ?? "1.0.0"} · {db.habits.length} habit{db.habits.length === 1 ? "" : "s"} on this device</Text>
        </View>
      </ScrollView>

      <ConfirmSheet testID="restore-backup-sheet" visible={!!pending} title="Restore this backup?" loading={busy}
        message={pending ? `Backup from ${formatLong(toKey(new Date(pending.exportedAt)))} with ${pending.db.habits.length} habit${pending.db.habits.length === 1 ? "" : "s"} and ${pending.db.completions.length} completion${pending.db.completions.length === 1 ? "" : "s"}. This replaces everything currently on this device. Reminders will be off until you turn them on again.` : ""}
        confirmLabel="Restore" onCancel={() => setPending(null)}
        onConfirm={async () => { const b = pending!; setBusy(true); const ok = await restoreBackup(b.db, b.settings); setBusy(false); setPending(null); if (ok) toast.show("Garden restored. Welcome back!"); }} />
      <ConfirmSheet testID="reset-progress-sheet" visible={sheet === "reset"} title="Reset progress?" loading={busy}
        message="Your habits stay, but every completion record is removed. XP, streaks and plant growth will start again from a seed. This can't be undone."
        confirmLabel="Reset progress" onCancel={() => setSheet(null)}
        onConfirm={async () => { setBusy(true); const ok = await resetProgress(); setBusy(false); setSheet(null); if (ok) toast.show("Progress reset. Your habits are still here."); }} />
      <ConfirmSheet testID="delete-all-sheet" visible={sheet === "delete"} title="Delete everything?" danger requireText="DELETE" loading={busy}
        message="This permanently removes all habits, plants, completion history, settings and scheduled reminders from this device. You'll return to a fresh start."
        confirmLabel="Delete all" onCancel={() => setSheet(null)}
        onConfirm={async () => { setBusy(true); await deleteAll(); setBusy(false); setSheet(null); }} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontFamily: fonts.display, fontSize: 28, color: c.onSurface },
  content: { padding: spacing.lg, gap: spacing.sm },
  section: { fontFamily: fonts.body, fontSize: 13, color: c.muted, textTransform: "uppercase", letterSpacing: 0.8, marginTop: spacing.md },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.sm },
  nameInput: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: spacing.md, fontFamily: fonts.body, fontSize: 16, color: c.onSurface, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  chips: { flexDirection: "row", gap: spacing.sm, padding: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.sm, minHeight: 56 },
  iconBox: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontFamily: fonts.body, fontSize: 15, fontWeight: "500", color: c.onSurface },
  rowSub: { fontFamily: fonts.body, fontSize: 13, color: c.muted, lineHeight: 18 },
  link: { fontFamily: fonts.body, fontSize: 14, color: c.brandPrimary },
  about: { alignItems: "center", paddingVertical: spacing.xl, gap: 4 },
  appName: { fontFamily: fonts.display, fontSize: 20, color: c.onSurface },
}));
