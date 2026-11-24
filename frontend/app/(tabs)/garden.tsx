import Feather from "@react-native-vector-icons/feather";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GardenScene } from "@/src/components/garden-scene";
import { Plant } from "@/src/components/plant";
import { SEASON_COPY, seasonFor } from "@/src/components/season-backdrop";
import { Button, Chip } from "@/src/components/ui";
import { fromKey } from "@/src/data/dates";
import { habitStats, Status } from "@/src/data/model";
import { useApp } from "@/src/data/store";
import { usesNativeTabs } from "@/src/navigation";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const FILTERS: { key: Status; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "archived", label: "Archived" },
];

export default function GardenScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { idx, today, settings, updateSettings } = useApp();
  const [filter, setFilter] = useState<Status>("active");
  const [arranging, setArranging] = useState(false);
  const [sceneMin, setSceneMin] = useState(420);
  const list = idx.filter((ix) => ix.habit.currentStatus === filter);
  const items = list.map((ix) => ({ ix, s: habitStats(ix, today) }));
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const bloomed = idx.filter((ix) => ix.done.size >= 15).length;
  const season = seasonFor(fromKey(today), settings.hemisphere ?? "north");
  const sc = SEASON_COPY[season];
  const layout = settings.gardenLayout ?? {};
  const onDrop = (id: string, fx: number, fy: number) =>
    updateSettings({ gardenLayout: { ...(settings.gardenLayout ?? {}), [id]: [Math.min(Math.max(fx, 0), 1), Math.max(0, Math.round(fy))] } });
  const tidy = () => {
    const next = { ...layout };
    list.forEach((ix) => delete next[ix.habit.id]);
    updateSettings({ gardenLayout: next });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Your garden</Text>
            <Text style={styles.sub}>{idx.length} plant{idx.length === 1 ? "" : "s"} · {bloomed} fully grown or in bloom</Text>
          </View>
          {list.length > 0 && (
            <Pressable testID="garden-arrange-button" accessibilityRole="button" accessibilityState={{ selected: arranging }}
              accessibilityLabel={arranging ? "Done arranging" : "Arrange pots"} onPress={() => setArranging((a) => !a)}
              style={[styles.arrange, arranging && styles.arrangeOn]}>
              <Feather name={arranging ? "check" : "move"} size={16} color={arranging ? colors.onBrandPrimary : colors.onSurface} />
              <Text style={[styles.arrangeText, arranging && { color: colors.onBrandPrimary }]}>{arranging ? "Done" : "Arrange"}</Text>
            </Pressable>
          )}
        </View>
        <View style={styles.season} testID="garden-season">
          <Feather name={sc.icon as any} size={14} color={colors.onBrandTertiary} />
          <Text style={styles.seasonText}>{sc.label} · {sc.line}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
          {FILTERS.map((f) => (
            <Chip key={f.key} testID={`garden-filter-${f.key}`} label={`${f.label} (${idx.filter((ix) => ix.habit.currentStatus === f.key).length})`}
              selected={filter === f.key} onPress={() => { setFilter(f.key); setArranging(false); }} />
          ))}
        </ScrollView>
      </View>
      <ScrollView testID="garden-grid" onLayout={(e) => setSceneMin(Math.max(320, e.nativeEvent.layout.height - spacing.lg * 2 - 40))}
        contentContainerStyle={[styles.grid, { paddingBottom: bottomChrome + spacing.xl }]}>
        {list.length === 0 ? (
          <View testID="garden-empty" style={styles.empty}>
            <Plant species="bonsai" stage={0} size={90} />
            <Text style={styles.emptyText}>
              {filter === "active" ? "Time to sow some seeds." : filter === "paused" ? "No paused habits. Paused plants rest here safely." : "No archived habits. Archived plants keep their growth here."}
            </Text>
            {filter === "active" && <Button testID="garden-add-habit" label="Plant a habit" icon="plus" onPress={() => router.push("/habit/new")} />}
          </View>
        ) : (
          <>
            <Text testID="garden-hint" style={styles.hint}>
              {arranging ? "Press and hold a pot, then drag it anywhere on the grass. Tap Done when finished." : "Tap a pot to see its habit. Tap Arrange to move pots around."}
            </Text>
            <GardenScene items={items} layout={layout} arranging={arranging} season={season} minHeight={sceneMin}
              onDrop={onDrop} onOpen={(id) => router.push(`/habit/${id}`)} />
            {arranging && <Button testID="garden-tidy-button" label="Tidy into rows" icon="grid" variant="ghost" onPress={tidy} />}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: spacing.lg },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  arrange: { flexDirection: "row", alignItems: "center", gap: 6, height: 44, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: c.borderStrong },
  arrangeOn: { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary },
  arrangeText: { fontFamily: fonts.body, fontSize: 14, color: c.onSurface },
  hint: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
  season: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, marginTop: spacing.sm, backgroundColor: c.brandTertiary, borderRadius: radius.pill, paddingHorizontal: spacing.md, height: 30 },
  seasonText: { fontFamily: fonts.body, fontSize: 13, color: c.onBrandTertiary },
  title: { fontFamily: fonts.display, fontSize: 28, color: c.onSurface },
  sub: { fontFamily: fonts.body, fontSize: 14, color: c.muted, marginTop: 2 },
  chipRow: { height: 56, flexGrow: 0, marginHorizontal: -spacing.lg },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, alignItems: "center" },
  grid: { padding: spacing.lg, gap: spacing.md },
  card: { flex: 1, maxWidth: "50%", backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: c.border, gap: 2 },
  cardGrown: { borderColor: c.accentYellow, borderWidth: 1.5 },
  shelf: { alignItems: "center", borderBottomWidth: 3, borderBottomColor: c.soil, marginBottom: spacing.sm, paddingTop: spacing.md },
  badge: { position: "absolute", top: 8, left: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.warning, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, zIndex: 1 },
  badgeText: { fontFamily: fonts.body, fontSize: 11, color: c.onWarning },
  name: { fontFamily: fonts.body, fontSize: 15, fontWeight: "500", color: c.onSurface },
  meta: { fontFamily: fonts.body, fontSize: 12, color: c.muted },
  empty: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  emptyText: { fontFamily: fonts.body, fontSize: 15, color: c.onSurfaceSecondary, textAlign: "center", maxWidth: 280 },
}));
