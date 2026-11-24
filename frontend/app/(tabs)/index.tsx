import Feather from "@react-native-vector-icons/feather";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HabitRow } from "@/src/components/habit-row";
import { Plant } from "@/src/components/plant";
import { Button } from "@/src/components/ui";
import { WeeklyReflection } from "@/src/components/weekly-reflection";
import { addDays, formatLong, fromKey, weekdayLetter } from "@/src/data/dates";
import { habitStats, isScheduled, speciesLabel, stageName, statusOn } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function TodayScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { idx, today, db, settings, updateSettings } = useApp();
  const [selected, setSelected] = useState(today);
  const prevToday = useRef(today);
  const stripRef = useRef<any>(null);

  useEffect(() => {
    if (prevToday.current !== today) {
      setSelected((s) => (s === prevToday.current ? today : s));
      prevToday.current = today;
    }
  }, [today]);

  const days = useMemo(() => Array.from({ length: 17 }, (_, i) => addDays(today, i - 13)), [today]);
  const scheduled = idx.filter((ix) => isScheduled(ix, selected)).sort((a, b) => a.habit.targetTime.localeCompare(b.habit.targetTime));
  const resting = idx.filter((ix) => !isScheduled(ix, selected) && selected >= ix.habit.createdDate && statusOn(ix, selected) === "active");
  const completed = scheduled.filter((ix) => ix.done.has(selected)).length;
  const active = idx.filter((ix) => ix.habit.currentStatus === "active");
  const featured = scheduled.find((ix) => !ix.done.has(selected)) ?? scheduled[0] ?? active[0];
  const fStats = featured ? habitStats(featured, today) : null;
  const anyDroop = active.some((ix) => habitStats(ix, today).drooping);
  const hour = new Date().getHours();
  const greeting = `${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}${settings.userName ? `, ${settings.userName}!` : ""}`;
  const message = scheduled.length && completed === scheduled.length ? "All tended for today." : anyDroop && !fStats?.drooping ? "A missed day does not erase your growth." : "Every small action takes root.";
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const isFuture = selected > today;
  const showReflection = fromKey(today).getDay() === 0 && selected === today && idx.length > 0 && settings.reflectionDismissed !== today;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.headRow}>
          <View style={{ flex: 1 }}>
            <Text testID="today-greeting" style={styles.greet} numberOfLines={2}>{greeting}</Text>
            <Text testID="today-selected-date" style={styles.date}>{selected === today ? "Today, " : ""}{formatLong(selected)}</Text>
          </View>
          <View testID="today-xp" style={styles.xp} accessibilityLabel={`${db.completions.length * 10} XP`}>
            <Feather name="star" size={14} color={colors.onBrandTertiary} />
            <Text style={styles.xpText}>{db.completions.length * 10} XP</Text>
          </View>
        </View>
        <ScrollView ref={stripRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}
          onContentSizeChange={() => stripRef.current?.scrollToEnd({ animated: false })}>
          {days.map((d) => {
            const sel = d === selected;
            return (
              <Pressable key={d} testID={`date-${d}`} onPress={() => setSelected(d)} accessibilityRole="button" accessibilityState={{ selected: sel }}
                accessibilityLabel={`${formatLong(d)}${d === today ? ", today" : ""}${d > today ? ", upcoming" : ""}`}
                style={[styles.day, sel && styles.daySel, d > today && !sel && styles.dayFuture]}>
                <Text style={[styles.dayW, sel && styles.dayTextSel]}>{weekdayLetter(d)}</Text>
                <Text style={[styles.dayN, sel && styles.dayTextSel]}>{fromKey(d).getDate()}</Text>
                {d === today && <View style={[styles.dot, sel && { backgroundColor: colors.onBrandPrimary }]} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomChrome + spacing.xl }]}>
        {idx.length === 0 ? (
          <View testID="today-empty-state" style={styles.empty}>
            <Plant species="succulent" stage={0} size={120} />
            <Text style={styles.emptyTitle}>Your garden is waiting</Text>
            <Text style={styles.emptyText}>Start with one small habit. Each time you complete it, its plant grows a little.</Text>
            <Button testID="plant-first-habit-button" label="Plant your first habit" icon="plus" onPress={() => router.push("/habit/new")} />
          </View>
        ) : (
          <>
            {showReflection && <WeeklyReflection idx={idx} end={today} onDismiss={() => updateSettings({ reflectionDismissed: today })} />}
            {featured && fStats && (
              <Animated.View entering={FadeInDown.duration(400)}>
                <Pressable testID="featured-plant-card" onPress={() => router.push(`/habit/${featured.habit.id}`)} style={styles.hero}
                  accessibilityLabel={`Featured plant: ${featured.habit.name}, ${stageName(fStats.stage, featured.habit.plantSpecies)}`}>
                  <Plant species={featured.habit.plantSpecies} stage={fStats.stage} drooping={fStats.drooping} size={110} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={styles.heroLabel}>{speciesLabel(featured.habit.plantSpecies)} · {stageName(fStats.stage, featured.habit.plantSpecies)}</Text>
                    <Text style={styles.heroName} numberOfLines={2}>{featured.habit.name}</Text>
                    <Text style={styles.heroMsg}>{fStats.drooping ? "A little droopy. One tending will perk it up." : fStats.stage < 4 ? `${fStats.remaining} more to ${stageName(fStats.stage + 1, featured.habit.plantSpecies)}` : "Fully grown. A true achievement."}</Text>
                  </View>
                </Pressable>
              </Animated.View>
            )}

            <View style={styles.progressCard}>
              <View style={styles.progressHead}>
                <Text testID="today-progress-count" style={styles.progressText}>
                  {scheduled.length ? `${completed} of ${scheduled.length} tended` : "Nothing scheduled"}
                </Text>
                <Text style={styles.progressMsg}>{scheduled.length ? message : "A rest day for your garden."}</Text>
              </View>
              <View style={styles.bar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: scheduled.length || 1, now: completed }}>
                <View style={[styles.barFill, { width: `${scheduled.length ? (completed / scheduled.length) * 100 : 0}%` }]} />
              </View>
            </View>

            {isFuture && <Text style={styles.note}>This day hasn&apos;t arrived yet. You can tend these habits on the day.</Text>}

            <View style={{ gap: spacing.md }}>
              {scheduled.map((ix) => <HabitRow key={ix.habit.id} ix={ix} date={selected} />)}
            </View>

            {resting.length > 0 && (
              <View style={{ gap: spacing.sm }}>
                <Text style={styles.section}>Resting today (not scheduled)</Text>
                {resting.map((ix) => (
                  <Pressable key={ix.habit.id} testID={`resting-${ix.habit.id}`} onPress={() => router.push(`/habit/${ix.habit.id}`)} style={styles.restRow}>
                    <Feather name="moon" size={16} color={colors.muted} />
                    <Text style={styles.restText}>{ix.habit.name} · weekdays only</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Button testID="today-add-habit-button" label="Plant a new habit" icon="plus" variant="ghost" onPress={() => router.push("/habit/new")} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  header: { backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.divider },
  headRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg },
  greet: { fontFamily: fonts.display, fontSize: 28, color: c.onSurface },
  date: { fontFamily: fonts.body, fontSize: 14, color: c.muted, marginTop: 2 },
  xp: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.brandTertiary, paddingHorizontal: spacing.md, height: 32, borderRadius: radius.pill },
  xpText: { fontFamily: fonts.body, fontSize: 13, color: c.onBrandTertiary, fontWeight: "500" },
  strip: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  day: { width: 48, height: 64, flexShrink: 0, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceSecondary, gap: 2 },
  daySel: { backgroundColor: c.brandPrimary },
  dayFuture: { backgroundColor: c.surface, borderWidth: 1, borderStyle: "dashed", borderColor: c.borderStrong },
  dayW: { fontFamily: fonts.body, fontSize: 12, color: c.muted },
  dayN: { fontFamily: fonts.body, fontSize: 17, color: c.onSurface, fontWeight: "500" },
  dayTextSel: { color: c.onBrandPrimary },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: c.brandPrimary },
  content: { padding: spacing.lg, gap: spacing.lg },
  hero: { flexDirection: "row", alignItems: "center", gap: spacing.lg, backgroundColor: c.surfaceTertiary, borderRadius: radius.lg, padding: spacing.lg },
  heroLabel: { fontFamily: fonts.body, fontSize: 12, color: c.muted, textTransform: "uppercase", letterSpacing: 0.8 },
  heroName: { fontFamily: fonts.display, fontSize: 22, color: c.onSurface },
  heroMsg: { fontFamily: fonts.body, fontSize: 14, color: c.onSurfaceSecondary, lineHeight: 20 },
  progressCard: { gap: spacing.md },
  progressHead: { gap: 2 },
  progressText: { fontFamily: fonts.display, fontSize: 20, color: c.onSurface },
  progressMsg: { fontFamily: fonts.body, fontSize: 14, color: c.muted },
  bar: { height: 10, borderRadius: 5, backgroundColor: c.surfaceTertiary, overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: c.leaf, borderRadius: 5 },
  note: { fontFamily: fonts.body, fontSize: 14, color: c.onSurfaceSecondary, backgroundColor: c.surfaceSecondary, padding: spacing.md, borderRadius: radius.md },
  section: { fontFamily: fonts.body, fontSize: 13, color: c.muted, textTransform: "uppercase", letterSpacing: 0.8 },
  restRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderStyle: "dashed", borderColor: c.border },
  restText: { fontFamily: fonts.body, fontSize: 14, color: c.muted },
  empty: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  emptyTitle: { fontFamily: fonts.display, fontSize: 24, color: c.onSurface },
  emptyText: { fontFamily: fonts.body, fontSize: 15, color: c.onSurfaceSecondary, textAlign: "center", lineHeight: 22, maxWidth: 300, marginBottom: spacing.sm },
}));
