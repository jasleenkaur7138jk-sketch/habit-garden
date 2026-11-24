import Feather from "@react-native-vector-icons/feather";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { Plant } from "@/src/components/plant";
import { addDays, formatShort } from "@/src/data/dates";
import { HabitIdx, isScheduled, stageFor, stageName } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

// Calm summary of the 7 days ending on `end`, built only from real completion records.
export function WeeklyReflection({ idx, end, onDismiss }: { idx: HabitIdx[]; end: string; onDismiss?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const start = addDays(end, -6);
  const rows = idx
    .map((ix) => {
      const dates = [...ix.done];
      const week = dates.filter((d) => d >= start && d <= end).length;
      const before = stageFor(dates.filter((d) => d < start).length);
      const after = stageFor(dates.filter((d) => d <= end).length);
      return { ix, week, before, after };
    })
    .filter((r) => r.week > 0)
    .sort((a, b) => b.week - a.week || b.after - a.after)
    .slice(0, 3);
  const today = useApp().today;
  // Today's not-yet-tended habits aren't counted as untended; the day isn't over.
  let scheduled = 0;
  let completed = 0;
  for (let d = start; d <= end && d <= today; d = addDays(d, 1)) {
    for (const ix of idx) {
      if (!isScheduled(ix, d)) continue;
      const done = ix.done.has(d);
      if (d === today && !done) continue;
      scheduled += 1;
      if (done) completed += 1;
    }
  }
  const stats = { scheduled, completed };
  const grewStage = rows.filter((r) => r.after > r.before).length;
  const message = !stats.completed
    ? "A quiet week. Your garden is still here, ready whenever you are."
    : grewStage
      ? `${grewStage} plant${grewStage === 1 ? "" : "s"} reached a new stage this week. Lovely tending.`
      : "Steady care, one small action at a time.";

  return (
    <Animated.View entering={FadeInDown.duration(400)} style={styles.card} testID="weekly-reflection">
      <View style={styles.head}>
        <Feather name="sunrise" size={18} color={colors.onBrandTertiary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Weekly reflection</Text>
          <Text style={styles.sub}>{formatShort(start)} – {formatShort(end)}</Text>
        </View>
        {onDismiss && (
          <Pressable testID="weekly-reflection-dismiss" accessibilityRole="button" accessibilityLabel="Dismiss weekly reflection" onPress={onDismiss} style={styles.close}>
            <Feather name="x" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <Text style={styles.msg} testID="weekly-reflection-message">{message}</Text>
      <Text style={styles.sub} testID="weekly-reflection-total">
        {stats.scheduled ? `${stats.completed} of ${stats.scheduled} scheduled habits tended` : "No scheduled habits this week"}
      </Text>
      {rows.length > 0 && (
        <View style={styles.list}>
          <Text style={styles.label}>Grew the most</Text>
          {rows.map((r, i) => (
            <View key={r.ix.habit.id} style={styles.row} testID={`weekly-reflection-plant-${i}`}>
              <Plant species={r.ix.habit.plantSpecies} stage={r.after} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{r.ix.habit.name}</Text>
                <Text style={styles.sub}>
                  +{r.week} completion{r.week === 1 ? "" : "s"}
                  {r.after > r.before ? ` · now ${stageName(r.after, r.ix.habit.plantSpecies)}` : ` · ${stageName(r.after, r.ix.habit.plantSpecies)}`}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { fontFamily: fonts.display, fontSize: 19, color: c.onBrandTertiary },
  sub: { fontFamily: fonts.body, fontSize: 13, color: c.onBrandTertiary, opacity: 0.8 },
  msg: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: c.onBrandTertiary },
  close: { width: 48, height: 48, alignItems: "center", justifyContent: "center", marginRight: -spacing.md },
  list: { gap: spacing.sm, marginTop: spacing.xs },
  label: { fontFamily: fonts.body, fontSize: 12, color: c.onBrandTertiary, textTransform: "uppercase", letterSpacing: 0.8 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  name: { fontFamily: fonts.body, fontSize: 15, fontWeight: "500", color: c.onBrandTertiary },
}));
