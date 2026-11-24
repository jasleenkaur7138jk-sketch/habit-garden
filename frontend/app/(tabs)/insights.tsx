import Feather from "@react-native-vector-icons/feather";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BadgeGrid, useBadges } from "@/src/components/badges";
import { HabitRow } from "@/src/components/habit-row";
import { Chip } from "@/src/components/ui";
import { WeeklyReflection } from "@/src/components/weekly-reflection";
import { addDays, formatLong, fromKey, toKey, weekdayLetter } from "@/src/data/dates";
import { dayStatus, habitStats, isScheduled, rangeStats } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type DayKind = "full" | "partial" | "missed" | "none" | "future" | "today";

export default function InsightsScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { idx, today, db } = useApp();
  const [period, setPeriod] = useState<7 | 30>(7);
  const [month, setMonth] = useState(() => { const d = fromKey(today); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState<string | null>(null);
  const badges = useBadges();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  const start = addDays(today, -(period - 1));
  const stats = rangeStats(idx, start, today);
  const per = idx.map((ix) => ({ ix, s: habitStats(ix, today), r: rangeStats([ix], start, today) }));
  const bestCurrent = Math.max(0, ...per.map((p) => p.s.current));
  const bestLongest = Math.max(0, ...per.map((p) => p.s.longest));
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ d, ...dayStatus(idx, d) }));

  const kindOf = (d: string): DayKind => {
    if (d > today) return "future";
    const s = dayStatus(idx, d);
    if (!s.scheduled) return "none";
    if (s.completed === s.scheduled) return "full";
    if (s.completed > 0) return "partial";
    return d === today ? "today" : "missed";
  };
  const first = toKey(month);
  const lead = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => addDays(first, i))];
  const KIND_ICON: Record<DayKind, string | null> = { full: "check", partial: "minus", missed: "x", none: null, future: null, today: "circle" };
  const LEGEND: { k: DayKind; label: string }[] = [
    { k: "full", label: "All done" }, { k: "partial", label: "Partly done" }, { k: "missed", label: "Missed" }, { k: "none", label: "Not scheduled" },
  ];
  const selHabits = selected ? idx.filter((ix) => isScheduled(ix, selected) || ix.done.has(selected)) : [];

  const Cell = ({ k, children }: { k: DayKind; children?: React.ReactNode }) => (
    <View style={[styles.cell, styles[k]]}>
      {KIND_ICON[k] ? <Feather name={KIND_ICON[k] as any} size={10} color={k === "full" ? colors.onSuccess : colors.onSurfaceSecondary} style={styles.cellIcon} /> : null}
      {children}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>Insights</Text>
        <View style={styles.chips}>
          <Chip testID="insights-period-7" label="Last 7 days" selected={period === 7} onPress={() => setPeriod(7)} />
          <Chip testID="insights-period-30" label="Last 30 days" selected={period === 30} onPress={() => setPeriod(30)} />
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomChrome + spacing.xl }]}>
        <View style={styles.statsGrid}>
          <View style={[styles.stat, styles.statWide]}>
            <Text style={styles.statLabel}>Completion rate</Text>
            <Text testID="insights-completion-rate" style={styles.statBig}>{stats.rate === null ? "—" : `${stats.rate}%`}</Text>
            <Text testID="insights-completed-scheduled" style={styles.statSub}>
              {stats.scheduled ? `${stats.completed} of ${stats.scheduled} scheduled completed` : "No scheduled habits"}
            </Text>
          </View>
          <View style={styles.stat}><Text style={styles.statLabel}>Best current streak</Text><Text testID="insights-current-streak" style={styles.statNum}>{bestCurrent}</Text></View>
          <View style={styles.stat}><Text style={styles.statLabel}>Longest streak</Text><Text testID="insights-longest-streak" style={styles.statNum}>{bestLongest}</Text></View>
          <View style={styles.stat}><Text style={styles.statLabel}>Total XP</Text><Text testID="insights-xp" style={styles.statNum}>{db.completions.length * 10}</Text></View>
          <View style={styles.stat}><Text style={styles.statLabel}>Completions</Text><Text style={styles.statNum}>{db.completions.length}</Text></View>
        </View>

        <WeeklyReflection idx={idx} end={addDays(today, -fromKey(today).getDay())} />

        <View style={styles.card} testID="insights-milestones">
          <Text style={styles.cardTitle}>Milestones · {badges.filter((b) => b.earned).length} of {badges.length}</Text>
          <BadgeGrid badges={badges} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>This week</Text>
          <View style={styles.bars} testID="insights-weekly-chart">
            {week.map((w) => (
              <View key={w.d} style={styles.barCol} accessibilityLabel={`${formatLong(w.d)}: ${w.scheduled ? `${w.completed} of ${w.scheduled}` : "nothing scheduled"}`}>
                <Text style={styles.barVal}>{w.scheduled ? `${w.completed}/${w.scheduled}` : "–"}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { height: `${w.scheduled ? (w.completed / w.scheduled) * 100 : 0}%` }]} />
                </View>
                <Text style={[styles.barDay, w.d === today && { color: colors.brandPrimary }]}>{weekdayLetter(w.d)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.monthRow}>
            <Pressable testID="calendar-prev-month" accessibilityLabel="Previous month" style={styles.navBtn}
              onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
              <Feather name="chevron-left" size={20} color={colors.onSurface} />
            </Pressable>
            <Text style={styles.cardTitle}>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</Text>
            <Pressable testID="calendar-next-month" accessibilityLabel="Next month" style={styles.navBtn}
              onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
              <Feather name="chevron-right" size={20} color={colors.onSurface} />
            </Pressable>
          </View>
          <View style={styles.cal}>
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((w) => <Text key={w} style={styles.calHead}>{w}</Text>)}
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={styles.calSlot} />;
              const k = kindOf(d);
              return (
                <Pressable key={d} testID={`calendar-day-${d}`} style={styles.calSlot} onPress={() => setSelected(d)} disabled={k === "future"}
                  accessibilityLabel={`${formatLong(d)}: ${LEGEND.find((l) => l.k === k)?.label ?? (k === "today" ? "in progress" : "upcoming")}`}>
                  <View style={[styles.calDay, selected === d && styles.calSel]}>
                    <Cell k={k}><Text style={[styles.calNum, k === "full" && { color: colors.onSuccess }]}>{fromKey(d).getDate()}</Text></Cell>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.legend}>
            {LEGEND.map((l) => (
              <View key={l.k} style={styles.legendItem}><Cell k={l.k} /><Text style={styles.legendText}>{l.label}</Text></View>
            ))}
          </View>
        </View>

        {selected && (
          <View style={styles.card} testID="insights-selected-day">
            <Text style={styles.cardTitle}>{formatLong(selected)}</Text>
            {selHabits.length === 0 ? <Text style={styles.statSub}>No scheduled habits on this day.</Text> : (
              <>
                <Text style={styles.statSub}>Tap the circle to correct a past entry.</Text>
                {selHabits.map((ix) => <HabitRow key={ix.habit.id} ix={ix} date={selected} />)}
              </>
            )}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Per habit · last {period} days</Text>
          {per.length === 0 && <Text style={styles.statSub}>No habits yet. Your insights will grow with your garden.</Text>}
          {per.map(({ ix, s, r }) => (
            <View key={ix.habit.id} style={styles.habitRow} testID={`insights-habit-${ix.habit.id}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.habitName} numberOfLines={1}>{ix.habit.name}</Text>
                <Text style={styles.statSub}>Streak {s.current} · Best {s.longest} · {s.total} total</Text>
              </View>
              <Text style={styles.habitRate}>{r.rate === null ? "—" : `${r.rate}%`}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: c.divider },
  title: { fontFamily: fonts.display, fontSize: 28, color: c.onSurface },
  chips: { flexDirection: "row", gap: spacing.sm },
  content: { padding: spacing.lg, gap: spacing.lg },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  stat: { flexGrow: 1, flexBasis: "45%", backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: 4 },
  statWide: { flexBasis: "100%", backgroundColor: c.surfaceTertiary },
  statLabel: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
  statBig: { fontFamily: fonts.display, fontSize: 40, color: c.onSurface },
  statNum: { fontFamily: fonts.display, fontSize: 26, color: c.onSurface },
  statSub: { fontFamily: fonts.body, fontSize: 13, color: c.onSurfaceSecondary },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  cardTitle: { fontFamily: fonts.display, fontSize: 19, color: c.onSurface },
  bars: { flexDirection: "row", justifyContent: "space-between", height: 150 },
  barCol: { flex: 1, alignItems: "center", gap: 4 },
  barVal: { fontFamily: fonts.body, fontSize: 11, color: c.muted },
  barTrack: { flex: 1, width: 18, borderRadius: 9, backgroundColor: c.surfaceTertiary, justifyContent: "flex-end", overflow: "hidden" },
  barFill: { width: "100%", backgroundColor: c.leaf, borderRadius: 9 },
  barDay: { fontFamily: fonts.body, fontSize: 12, color: c.onSurfaceSecondary },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  cal: { flexDirection: "row", flexWrap: "wrap" },
  calHead: { width: "14.28%", textAlign: "center", fontFamily: fonts.body, fontSize: 12, color: c.muted, paddingBottom: 4 },
  calSlot: { width: "14.28%", aspectRatio: 1, padding: 2 },
  calDay: { flex: 1, borderRadius: radius.md, padding: 1, borderWidth: 2, borderColor: "transparent" },
  calSel: { borderColor: c.brandPrimary },
  cell: { flex: 1, minWidth: 18, minHeight: 18, borderRadius: radius.sm + 2, alignItems: "center", justifyContent: "center" },
  cellIcon: { position: "absolute", top: 2, right: 2 },
  full: { backgroundColor: c.success },
  partial: { backgroundColor: c.sage },
  missed: { borderWidth: 1.5, borderColor: c.borderStrong, borderStyle: "dashed" },
  none: { backgroundColor: c.surfaceTertiary },
  future: { opacity: 0.4 },
  today: { borderWidth: 1.5, borderColor: c.brandPrimary },
  calNum: { fontFamily: fonts.body, fontSize: 13, color: c.onSurface },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6, height: 24 },
  legendText: { fontFamily: fonts.body, fontSize: 12, color: c.onSurfaceSecondary },
  habitRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: c.divider },
  habitName: { fontFamily: fonts.body, fontSize: 15, fontWeight: "500", color: c.onSurface },
  habitRate: { fontFamily: fonts.display, fontSize: 20, color: c.onSurface },
}));
