import Feather from "@react-native-vector-icons/feather";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useNavigation, usePreventRemove, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Platform, Pressable, Switch, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Plant } from "@/src/components/plant";
import { useReminderPermission } from "@/src/components/reminder-permission";
import { Button, Chip, ConfirmSheet, ScreenHeader } from "@/src/components/ui";
import { dateFromTime, formatTime, isValidTime, timeFromDate } from "@/src/data/dates";
import { CATEGORIES, SPECIES } from "@/src/data/model";
import { HabitInput, useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const MAX = 100;

function TimeField({ value, onChange, testID, label }: { value: string; onChange: (v: string) => void; testID: string; label: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  if (Platform.OS === "web") {
    const [h, m] = value.split(":").map(Number);
    const shift = (mins: number) => {
      const t = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
      onChange(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
    };
    return (
      <View style={styles.timeRow} testID={testID}>
        <Pressable testID={`${testID}-minus`} accessibilityLabel={`${label} earlier`} onPress={() => shift(-15)} style={styles.stepBtn}><Feather name="minus" size={18} color={colors.onSurface} /></Pressable>
        <Text style={styles.timeText}>{formatTime(value)}</Text>
        <Pressable testID={`${testID}-plus`} accessibilityLabel={`${label} later`} onPress={() => shift(15)} style={styles.stepBtn}><Feather name="plus" size={18} color={colors.onSurface} /></Pressable>
      </View>
    );
  }
  return (
    <>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${label}: ${formatTime(value)}. Change`} onPress={() => setOpen(true)} style={styles.timeRow}>
        <Feather name="clock" size={18} color={colors.onSurfaceSecondary} />
        <Text style={styles.timeText}>{formatTime(value)}</Text>
        <Text style={styles.change}>Change</Text>
      </Pressable>
      {open && (
        <DateTimePicker value={dateFromTime(value)} mode="time" display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(e, d) => { setOpen(Platform.OS === "ios"); if (e.type === "set" && d) onChange(timeFromDate(d)); if (e.type === "dismissed") setOpen(false); }} />
      )}
    </>
  );
}

export function HabitForm({ initial, habitId }: { initial: HabitInput; habitId?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation();
  const { addHabit, updateHabit, settings, updateSettings } = useApp();
  const { ensure } = useReminderPermission();
  const [v, setV] = useState<HabitInput>(initial);
  const [errors, setErrors] = useState<{ name?: string; time?: string }>({});
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<any>(null);
  const savedRef = useRef(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  const set = <K extends keyof HabitInput>(k: K, val: HabitInput[K]) => setV((p) => ({ ...p, [k]: val }));

  usePreventRemove(dirty && !savedRef.current, ({ data }) => setPendingAction(data.action));

  const toggleReminder = async (on: boolean) => {
    if (on && !settings.remindersEnabled) {
      if (!(await ensure())) return;
      await updateSettings({ remindersEnabled: true });
    }
    set("reminderEnabled", on);
  };

  const save = async () => {
    if (saving || savedRef.current) return;
    const name = v.name.trim().replace(/\s+/g, " ");
    const e: typeof errors = {};
    if (!name) e.name = "Please give your habit a name.";
    else if (name.length > MAX) e.name = `Keep it under ${MAX} characters.`;
    if (!isValidTime(v.targetTime)) e.time = "Choose a valid target time.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const input = { ...v, name };
    const ok = habitId ? await updateHabit(habitId, input) : !!(await addHabit(input));
    setSaving(false);
    if (!ok) return;
    savedRef.current = true;
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={habitId ? "Edit habit" : "Plant a new habit"} />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text style={styles.label}>Habit name</Text>
          <TextInput testID="habit-name-input" value={v.name} onChangeText={(t) => { set("name", t); if (errors.name) setErrors({ ...errors, name: undefined }); }}
            placeholder="e.g. Read for 20 minutes" placeholderTextColor={colors.muted} maxLength={MAX + 20} style={[styles.input, errors.name && styles.inputError]}
            accessibilityLabel="Habit name" returnKeyType="done" />
          <View style={styles.helpRow}>
            {errors.name ? <Text testID="habit-name-error" style={styles.error}>{errors.name}</Text> : <View />}
            <Text style={styles.counter}>{v.name.trim().length}/{MAX}</Text>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.wrap}>
            {CATEGORIES.map((c) => <Chip key={c.key} testID={`category-${c.key}`} label={c.label} icon={c.icon} selected={v.category === c.key} onPress={() => set("category", c.key)} />)}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Schedule</Text>
          <View style={styles.wrap}>
            <Chip testID="schedule-daily" label="Every day" selected={v.frequency === "daily"} onPress={() => set("frequency", "daily")} />
            <Chip testID="schedule-weekdays" label="Weekdays (Mon–Fri)" selected={v.frequency === "weekdays"} onPress={() => set("frequency", "weekdays")} />
          </View>
          {habitId && v.frequency !== initial.frequency && <Text style={styles.hint}>The new schedule starts today. Past days keep their original schedule.</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Target time</Text>
          <TimeField testID="target-time-field" label="Target time" value={v.targetTime} onChange={(t) => { set("targetTime", t); if (!dirty || v.reminderTime === v.targetTime) set("reminderTime", t); }} />
          {errors.time && <Text style={styles.error}>{errors.time}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Plant</Text>
          <View style={styles.species}>
            {SPECIES.map((s) => (
              <Pressable key={s.key} testID={`species-${s.key}`} accessibilityRole="button" accessibilityState={{ selected: v.plantSpecies === s.key }} accessibilityLabel={s.label}
                onPress={() => set("plantSpecies", s.key)} style={[styles.speciesCard, v.plantSpecies === s.key && styles.speciesOn]}>
                <Plant species={s.key} stage={4} size={56} />
                <Text style={styles.speciesText}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <View style={styles.reminderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Reminder</Text>
              <Text style={styles.hint}>A local notification on scheduled days.</Text>
            </View>
            <Switch testID="habit-reminder-switch" accessibilityLabel="Remind me" value={v.reminderEnabled} onValueChange={toggleReminder}
              trackColor={{ true: colors.leaf, false: colors.surfaceTertiary }} thumbColor={colors.surface} />
          </View>
          {v.reminderEnabled && <TimeField testID="reminder-time-field" label="Reminder time" value={v.reminderTime} onChange={(t) => set("reminderTime", t)} />}
        </View>
      </KeyboardAwareScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button testID="habit-save-button" label={habitId ? "Save changes" : "Plant habit"} loading={saving} onPress={save} />
      </View>
      <ConfirmSheet testID="discard-changes-sheet" visible={!!pendingAction} title="Discard changes?" message="You have unsaved changes to this habit. Leaving now will lose them."
        confirmLabel="Discard" danger onCancel={() => setPendingAction(null)}
        onConfirm={() => { const a = pendingAction; setPendingAction(null); savedRef.current = true; navigation.dispatch(a); }} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl },
  field: { gap: spacing.sm },
  label: { fontFamily: fonts.body, fontSize: 15, fontWeight: "500", color: c.onSurface },
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: c.borderStrong, paddingHorizontal: spacing.lg, fontFamily: fonts.body, fontSize: 16, color: c.onSurface, backgroundColor: c.surfaceSecondary },
  inputError: { borderColor: c.error },
  helpRow: { flexDirection: "row", justifyContent: "space-between" },
  error: { fontFamily: fonts.body, fontSize: 13, color: c.error },
  counter: { fontFamily: fonts.body, fontSize: 12, color: c.muted },
  hint: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  timeRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, paddingHorizontal: spacing.md },
  timeText: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: c.onSurface, textAlign: "center" },
  change: { fontFamily: fonts.body, fontSize: 14, color: c.brandPrimary },
  stepBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  species: { flexDirection: "row", gap: spacing.sm },
  speciesCard: { flex: 1, alignItems: "center", paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, borderWidth: 2, borderColor: "transparent" },
  speciesOn: { borderColor: c.brandPrimary },
  speciesText: { fontFamily: fonts.body, fontSize: 12, color: c.onSurface },
  reminderRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, backgroundColor: c.surface },
}));
