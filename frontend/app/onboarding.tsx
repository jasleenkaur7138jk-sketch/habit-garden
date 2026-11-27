import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Plant } from "@/src/components/plant";
import { Button, Chip, ConfirmSheet } from "@/src/components/ui";
import { BackupFile, pickBackup } from "@/src/data/backup";
import { Category, Frequency, Species, SPECIES } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const SLIDES: { title: string; body: string; species: Species; stage: number }[] = [
  { title: "Plant a small habit", body: "Pick something tiny and kind, like a glass of water or ten quiet minutes.", species: "succulent", stage: 0 },
  { title: "Tend it when it's scheduled", body: "One tap marks it done for the day. Tap again to undo.", species: "lavender", stage: 2 },
  { title: "Watch it grow", body: "Every completion helps its plant grow, from a sprout to full bloom.", species: "sunflower", stage: 4 },
  { title: "Missed days don't erase growth", body: "A plant may droop for a bit, but it never dies. Your progress stays.", species: "bonsai", stage: 3 },
  { title: "Your records stay with you", body: "Everything is saved only on this device. No account, no cloud.", species: "lavender", stage: 4 },
];

const SUGGESTIONS: { name: string; category: Category; frequency: Frequency; targetTime: string; plantSpecies: Species }[] = [
  { name: "Drink a glass of water", category: "water", frequency: "daily", targetTime: "08:00", plantSpecies: "succulent" },
  { name: "Study for 45 minutes", category: "study", frequency: "weekdays", targetTime: "16:00", plantSpecies: "sunflower" },
  { name: "Read for 20 minutes", category: "study", frequency: "daily", targetTime: "21:00", plantSpecies: "lavender" },
  { name: "Walk for 30 minutes", category: "fitness", frequency: "daily", targetTime: "18:00", plantSpecies: "sunflower" },
  { name: "Meditate for 10 minutes", category: "mind", frequency: "daily", targetTime: "07:00", plantSpecies: "bonsai" },
  { name: "Go to bed before 11:30 PM", category: "mind", frequency: "daily", targetTime: "23:30", plantSpecies: "lavender" },
];

export default function Onboarding() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { updateSettings, addHabit, restoreBackup } = useApp();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [species, setSpecies] = useState<Species>("succulent");
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [pickError, setPickError] = useState(false);
  const [name, setName] = useState("");
  const { colors } = useTheme();
  const onPicker = step >= SLIDES.length;

  const doPick = async () => {
    setPickError(false);
    try {
      const b = await pickBackup();
      if (b) setPending(b);
    } catch {
      setPickError(true);
    }
  };
  const doRestore = async () => {
    const b = pending!;
    setBusy(true);
    const ok = await restoreBackup(b.db, b.settings);
    setBusy(false);
    setPending(null);
    if (ok) router.replace("/");
  };

  const finish = async (create: boolean) => {
    if (busy) return;
    setBusy(true);
    for (const s of SUGGESTIONS.filter((x) => picked.includes(x.name))) {
      await addHabit({ ...s, plantSpecies: species, reminderEnabled: false, reminderTime: s.targetTime });
    }
    const ok = await updateSettings({ onboardingCompleted: true, favoriteSpecies: species, userName: name.trim().replace(/\s+/g, " ").slice(0, 40) });
    setBusy(false);
    if (!ok) return;
    router.replace("/");
    if (create) router.push("/habit/new");
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
      <View style={styles.top}>
        <Text style={styles.brand}>Habit Bloom</Text>
        {!onPicker && (
          <Pressable testID="onboarding-skip" accessibilityRole="button" onPress={() => setStep(SLIDES.length)} style={styles.skip}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        )}
      </View>
      {!onPicker ? (
        <Animated.View key={step} entering={FadeIn.duration(350)} style={styles.slide} testID={`onboarding-slide-${step}`}>
          <Plant species={SLIDES[step].species} stage={SLIDES[step].stage} size={170} />
          <Text style={styles.title}>{SLIDES[step].title}</Text>
          <Text style={styles.body}>{SLIDES[step].body}</Text>
          <View style={styles.dots}>
            {SLIDES.map((_, i) => <View key={i} style={[styles.dot, i === step && styles.dotOn]} />)}
          </View>
        </Animated.View>
      ) : (
        <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.picker} testID="onboarding-suggestions">
          <Text style={styles.title}>What should we call you?</Text>
          <TextInput testID="onboarding-name-input" value={name} onChangeText={setName} placeholder="Your first name (optional)" placeholderTextColor={colors.muted}
            maxLength={40} autoCapitalize="words" returnKeyType="done" accessibilityLabel="Your name" style={styles.nameInput} />
          <Text style={[styles.title, { fontSize: 24, marginTop: spacing.sm }]}>Choose your plant</Text>
          <Text style={styles.body}>Which plant would you like to grow? You can pick a different one for any habit later.</Text>
          <View style={styles.species}>
            {SPECIES.map((s) => (
              <Pressable key={s.key} testID={`onboarding-species-${s.key}`} accessibilityRole="button" accessibilityState={{ selected: species === s.key }}
                accessibilityLabel={`Grow ${s.label}`} onPress={() => setSpecies(s.key)} style={[styles.speciesCard, species === s.key && styles.speciesOn]}>
                <Plant species={s.key} stage={4} size={58} />
                <Text style={styles.speciesText}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.title, { fontSize: 24, marginTop: spacing.md }]}>Plant your first habit</Text>
          <Text style={styles.body}>Choose any suggestions you&apos;d like, or create your own. Nothing is added unless you pick it.</Text>
          <View style={styles.wrap}>
            {SUGGESTIONS.map((s, i) => (
              <Chip key={s.name} testID={`suggestion-${i}`} label={s.name} selected={picked.includes(s.name)}
                onPress={() => setPicked((p) => (p.includes(s.name) ? p.filter((x) => x !== s.name) : [...p, s.name]))} />
            ))}
          </View>
        </KeyboardAwareScrollView>
      )}
      <View style={styles.footer}>
        {!onPicker ? (
          <Button testID="onboarding-next" label={step === SLIDES.length - 1 ? "Get started" : "Next"} onPress={() => setStep(step + 1)} />
        ) : (
          <>
            {picked.length > 0 && <Button testID="onboarding-add-selected" label={`Add ${picked.length} selected`} loading={busy} onPress={() => finish(false)} />}
            <Button testID="onboarding-create-own" label="Create my own habit" variant={picked.length ? "ghost" : "primary"} disabled={busy} onPress={() => finish(true)} />
            <Pressable testID="onboarding-restore" accessibilityRole="button" onPress={doPick} style={styles.skip}>
              <Text style={styles.skipText}>Moving from another phone? Restore a backup</Text>
            </Pressable>
          </>
        )}
      </View>
      {pickError && <Text testID="onboarding-restore-error" style={[styles.body, { marginTop: spacing.sm }]}>That file isn&apos;t a Habit Bloom backup, or it couldn&apos;t be read.</Text>}
      <ConfirmSheet testID="onboarding-restore-sheet" visible={!!pending} title="Restore this backup?" loading={busy}
        message={pending ? `${pending.db.habits.length} habit${pending.db.habits.length === 1 ? "" : "s"} and ${pending.db.completions.length} completion${pending.db.completions.length === 1 ? "" : "s"} will be restored to this phone. Reminders stay off until you turn them on in Settings.` : ""}
        confirmLabel="Restore" onCancel={() => setPending(null)} onConfirm={doRestore} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface, paddingHorizontal: spacing.xl },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  brand: { fontFamily: fonts.display, fontSize: 20, color: c.leafDark },
  skip: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  skipText: { fontFamily: fonts.body, fontSize: 16, color: c.muted },
  slide: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.lg },
  title: { fontFamily: fonts.display, fontSize: 30, color: c.onSurface, textAlign: "center" },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.onSurfaceSecondary, textAlign: "center", maxWidth: 320, alignSelf: "center" },
  dots: { flexDirection: "row", gap: 6, marginTop: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.border },
  dotOn: { width: 22, backgroundColor: c.brandPrimary },
  picker: { gap: spacing.lg, paddingVertical: spacing.xl },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, justifyContent: "center" },
  species: { flexDirection: "row", gap: spacing.sm },
  nameInput: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: c.borderStrong, paddingHorizontal: spacing.lg, fontFamily: fonts.body, fontSize: 16, color: c.onSurface, backgroundColor: c.surfaceSecondary },
  speciesCard: { flex: 1, alignItems: "center", paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, borderWidth: 2, borderColor: "transparent" },
  speciesOn: { borderColor: c.brandPrimary },
  speciesText: { fontFamily: fonts.body, fontSize: 12, color: c.onSurface },
  footer: { gap: spacing.md },
}));
