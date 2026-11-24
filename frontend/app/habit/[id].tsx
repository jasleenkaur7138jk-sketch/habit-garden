import Feather from "@react-native-vector-icons/feather";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Plant } from "@/src/components/plant";
import { ShareBloomButton } from "@/src/components/share-bloom";
import { useReminderPermission } from "@/src/components/reminder-permission";
import { useToast } from "@/src/components/toast";
import { Button, ConfirmSheet, ScreenHeader, Toggle } from "@/src/components/ui";
import { addDays, formatShort, formatTime } from "@/src/data/dates";
import { categoryOf, freqOn, habitStats, isScheduled, speciesLabel, stageName, Status } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function HabitDetail() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { idx, today, setStatus, deleteHabit, updateHabit, settings, updateSettings } = useApp();
  const { ensure } = useReminderPermission();
  const [confirm, setConfirm] = useState(false);
  const ix = idx.find((x) => x.habit.id === id);

  if (!ix) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Habit" />
        <View style={styles.missing} testID="habit-not-found">
          <Text style={styles.body}>This habit no longer exists. It may have been deleted.</Text>
          <Button testID="habit-not-found-home" label="Back to Today" onPress={() => router.replace("/")} />
        </View>
      </View>
    );
  }
  const h = ix.habit;
  const s = habitStats(ix, today);
  const freq = freqOn(ix, today);
  const nextName = s.stage < 4 ? stageName(s.stage + 1, h.plantSpecies) : null;
  const recent = Array.from({ length: 14 }, (_, i) => addDays(today, -i)).filter((d) => d >= h.createdDate);

  const changeStatus = async (st: Status, msg: string) => {
    if (await setStatus(h.id, st)) toast.show(msg);
  };
  const toggleReminder = async (on: boolean) => {
    if (on && !settings.remindersEnabled) {
      if (!(await ensure())) return;
      await updateSettings({ remindersEnabled: true });
    }
    await updateHabit(h.id, { name: h.name, category: h.category, frequency: freq, targetTime: h.targetTime, plantSpecies: h.plantSpecies, reminderEnabled: on, reminderTime: h.reminderTime });
  };

  const Fact = ({ label, value, testID }: { label: string; value: string; testID: string }) => (
    <View style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text testID={testID} style={styles.factValue}>{value}</Text></View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title={h.name} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.hero}>
          <Plant testID="detail-plant" species={h.plantSpecies} stage={s.stage} drooping={s.drooping} size={160} />
          <Text style={styles.stage} testID="detail-stage">{stageName(s.stage, h.plantSpecies)} {speciesLabel(h.plantSpecies)}</Text>
          <Text style={styles.body} testID="detail-next-stage">
            {nextName ? `${s.remaining} more completion${s.remaining === 1 ? "" : "s"} to ${nextName}` : "Fully grown. This plant is an achievement."}
          </Text>
          {s.drooping && <Text style={styles.droop}>Drooping a little after a missed day. Its growth is safe.</Text>}
          <View style={[styles.status, h.currentStatus !== "active" && { backgroundColor: colors.warning }]}>
            <Text testID="detail-status" style={[styles.statusText, h.currentStatus !== "active" && { color: colors.onWarning }]}>
              {h.currentStatus === "active" ? "Active" : h.currentStatus === "paused" ? "Paused" : "Archived"}
            </Text>
          </View>
        </View>

        <View style={styles.grid}>
          <Fact testID="detail-total" label="Completions" value={String(s.total)} />
          <Fact testID="detail-xp" label="XP earned" value={String(s.total * 10)} />
          <Fact testID="detail-current-streak" label="Current streak" value={String(s.current)} />
          <Fact testID="detail-longest-streak" label="Longest streak" value={String(s.longest)} />
        </View>

        <View style={styles.card}>
          <Row icon={categoryOf(h.category).icon} text={`Category: ${categoryOf(h.category).label}`} />
          <Row icon="calendar" text={`Schedule: ${freq === "daily" ? "Every day" : "Weekdays (Mon–Fri)"}`} />
          <Row icon="clock" text={`Target time: ${formatTime(h.targetTime)}`} />
          <View style={styles.rowLine}>
            <Feather name="bell" size={16} color={colors.onSurfaceSecondary} />
            <Text style={[styles.rowText, { flex: 1 }]}>
              {h.reminderEnabled ? `Reminder at ${formatTime(h.reminderTime)}${settings.remindersEnabled ? "" : " (reminders off in Settings)"}` : "Reminder off"}
            </Text>
            <Toggle testID="detail-reminder-switch" accessibilityLabel="Reminder for this habit" value={h.reminderEnabled} onValueChange={toggleReminder}
              disabled={h.currentStatus !== "active"} />
          </View>
        </View>

        <View style={styles.card} testID="detail-history">
          <Text style={styles.cardTitle}>Last 14 days</Text>
          <View style={styles.history}>
            {recent.map((d) => {
              const done = ix.done.has(d);
              const sched = isScheduled(ix, d);
              const label = done ? "Done" : !sched ? "Not scheduled" : d === today ? "Open" : "Missed";
              return (
                <View key={d} style={styles.histItem} accessibilityLabel={`${formatShort(d)}: ${label}`}>
                  <View style={[styles.histDot, done && { backgroundColor: colors.success, borderColor: colors.success }, !sched && !done && { borderStyle: "dashed", opacity: 0.5 }]}>
                    {done && <Feather name="check" size={12} color={colors.onSuccess} />}
                  </View>
                  <Text style={styles.histText}>{formatShort(d).split(",")[0]}</Text>
                  <Text style={styles.histSub}>{label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.actions}>
          {s.stage === 4 && <ShareBloomButton habit={h} total={s.total} />}
          <Button testID="detail-edit-button" label="Edit habit" icon="edit-2" variant="secondary" onPress={() => router.push(`/habit/edit/${h.id}`)} />
          {h.currentStatus === "active" && <Button testID="detail-pause-button" label="Pause" icon="pause" variant="secondary" onPress={() => changeStatus("paused", "Paused. No missed days while it rests.")} />}
          {h.currentStatus === "paused" && <Button testID="detail-resume-button" label="Resume" icon="play" variant="secondary" onPress={() => changeStatus("active", "Welcome back. Habit resumed.")} />}
          {h.currentStatus !== "archived" ? (
            <Button testID="detail-archive-button" label="Archive" icon="archive" variant="ghost" onPress={() => changeStatus("archived", "Archived. Its plant and history are kept.")} />
          ) : (
            <Button testID="detail-restore-button" label="Restore to routine" icon="rotate-ccw" variant="secondary" onPress={() => changeStatus("active", "Restored to your routine.")} />
          )}
          <Button testID="detail-delete-button" label="Delete permanently" icon="trash-2" variant="danger" onPress={() => setConfirm(true)} />
        </View>
      </ScrollView>
      <ConfirmSheet testID="delete-habit-sheet" visible={confirm} danger title="Delete this habit?" confirmLabel="Delete forever"
        message={`“${h.name}”, its ${speciesLabel(h.plantSpecies).toLowerCase()} plant, ${s.total === 0 ? "its settings" : s.total === 1 ? "its 1 completion record" : `all ${s.total} completion records`} and its reminders will be permanently removed. Archive it instead if you want to keep its history.`}
        onCancel={() => setConfirm(false)}
        onConfirm={async () => { setConfirm(false); if (await deleteHabit(h.id)) { toast.show("Habit deleted."); if (router.canGoBack()) router.back(); else router.replace("/"); } }} />
    </View>
  );

  function Row({ icon, text }: { icon: string; text: string }) {
    return (
      <View style={styles.rowLine}><Feather name={icon as any} size={16} color={colors.onSurfaceSecondary} /><Text style={styles.rowText}>{text}</Text></View>
    );
  }
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  content: { padding: spacing.lg, gap: spacing.lg },
  missing: { padding: spacing.xl, gap: spacing.lg },
  hero: { alignItems: "center", gap: spacing.sm, backgroundColor: c.surfaceTertiary, borderRadius: radius.lg, padding: spacing.xl },
  stage: { fontFamily: fonts.display, fontSize: 24, color: c.onSurface },
  body: { fontFamily: fonts.body, fontSize: 15, color: c.onSurfaceSecondary, textAlign: "center" },
  droop: { fontFamily: fonts.body, fontSize: 13, color: c.muted, textAlign: "center" },
  status: { backgroundColor: c.success, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 4, marginTop: spacing.xs },
  statusText: { fontFamily: fonts.body, fontSize: 13, color: c.onSuccess },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  fact: { flexGrow: 1, flexBasis: "45%", backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg },
  factLabel: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
  factValue: { fontFamily: fonts.display, fontSize: 26, color: c.onSurface },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  cardTitle: { fontFamily: fonts.display, fontSize: 18, color: c.onSurface },
  rowLine: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 32 },
  rowText: { fontFamily: fonts.body, fontSize: 15, color: c.onSurface },
  history: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  histItem: { width: 64, alignItems: "center", gap: 2 },
  histDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center" },
  histText: { fontFamily: fonts.body, fontSize: 11, color: c.onSurface },
  histSub: { fontFamily: fonts.body, fontSize: 10, color: c.muted },
  actions: { gap: spacing.md },
}));
