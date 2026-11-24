import Feather from "@react-native-vector-icons/feather";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from "react-native-reanimated";

import { useCelebration } from "@/src/components/celebration";
import { formatTime } from "@/src/data/dates";
import { categoryOf, HabitIdx } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function HabitRow({ ix, date }: { ix: HabitIdx; date: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const { today, toggleCompletion } = useApp();
  const { celebrate, dismiss: dismissCelebration } = useCelebration();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const h = ix.habit;
  const done = ix.done.has(date);
  const future = date > today;
  const cat = categoryOf(h.category);

  const onToggle = async () => {
    if (!reduced) scale.value = withSequence(withSpring(1.18, { damping: 6 }), withSpring(1));
    if (Platform.OS !== "web") Haptics.impactAsync(done ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
    const willBloom = !done && ix.done.size === 14;
    if (willBloom) celebrate(h); // open first so badge toasts wait until it closes
    const ok = await toggleCompletion(h.id, date);
    if (!ok && willBloom) dismissCelebration();
  };

  return (
    <View style={[styles.row, done && styles.rowDone]} testID={`habit-row-${h.id}`}>
      <Pressable
        testID={`habit-open-${h.id}`}
        accessibilityRole="button"
        accessibilityLabel={`Open details for ${h.name}`}
        onPress={() => router.push(`/habit/${h.id}`)}
        style={styles.main}
      >
        <View style={styles.catIcon}>
          <Feather name={cat.icon as any} size={18} color={colors.onBrandTertiary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, done && styles.nameDone]} numberOfLines={2}>{h.name}</Text>
          <Text style={styles.meta}>{cat.label} · {formatTime(h.targetTime)}{future ? " · Upcoming" : ""}</Text>
        </View>
      </Pressable>
      <Animated.View style={anim}>
        <Pressable
          testID={`habit-toggle-${h.id}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done, disabled: future }}
          accessibilityLabel={future ? `${h.name} can be completed on the day` : done ? `Undo completion of ${h.name}` : `Mark ${h.name} complete`}
          disabled={future}
          onPress={onToggle}
          style={[styles.check, done && styles.checkOn, future && styles.checkFuture]}
        >
          {done ? <Feather name="check" size={22} color={colors.onSuccess} /> : future ? <Feather name="lock" size={16} color={colors.muted} /> : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, paddingRight: spacing.md, borderWidth: 1, borderColor: c.border },
  rowDone: { borderColor: c.sage },
  main: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, minHeight: 72 },
  catIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  name: { fontFamily: fonts.body, fontSize: 16, color: c.onSurface, fontWeight: "500" },
  nameDone: { color: c.onSurfaceSecondary },
  meta: { fontFamily: fonts.body, fontSize: 13, color: c.muted, marginTop: 2 },
  check: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: c.success, borderColor: c.success },
  checkFuture: { borderStyle: "dashed", opacity: 0.7 },
}));
