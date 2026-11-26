import Feather from "@react-native-vector-icons/feather";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Dimensions, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBadges } from "@/src/components/badges";
import { DecorTray } from "@/src/components/decor-tray";
import { GardenScene } from "@/src/components/garden-scene";
import { ShareGardenButton } from "@/src/components/share-garden";
import { Decor, DECOR_INFO, DecorKind, defaultPos, isUnlocked, Pos, POT_H, POT_W, ROW_H } from "@/src/data/garden";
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
  const activeItems = filter === "active" ? items : idx.filter((ix) => ix.habit.currentStatus === "active").map((ix) => ({ ix, s: habitStats(ix, today) }));
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const bloomed = idx.filter((ix) => ix.done.size >= 15).length;
  const season = seasonFor(fromKey(today), settings.hemisphere ?? "north");
  const sc = SEASON_COPY[season];
  const layout = settings.gardenLayout ?? {};
  const onDrop = (id: string, fx: number, fy: number) =>
    updateSettings({ gardenLayout: { ...(settings.gardenLayout ?? {}), [id]: [Math.min(Math.max(fx, 0), 1), Math.max(0, Math.round(fy))] } });
  // Decorations unlock every 2 badges; ones placed earlier stay hidden if their badges are undone.
  const earned = useBadges().filter((b) => b.earned).length;
  const allDecor = settings.gardenDecor ?? [];
  const decor = allDecor.filter((d) => isUnlocked(d.kind, earned));
  const saveDecor = (next: Decor[]) => updateSettings({ gardenDecor: next });
  const addDecor = (kind: DecorKind) => {
    // Start each new piece in a spot clear of every pot and decoration (real sizes), so it's easy to grab.
    const sceneW = Dimensions.get("window").width - spacing.lg * 2;
    type R = [number, number, number, number];
    const rect = (p: Pos, w: number, h: number): R => { const x = p[0] * Math.max(1, sceneW - w); return [x, p[1], x + w, p[1] + h]; };
    const occupied: R[] = [
      ...allDecor.map((d) => rect(d.pos, DECOR_INFO[d.kind].w, DECOR_INFO[d.kind].h)),
      ...items.map((it, i) => rect(layout[it.ix.habit.id] ?? defaultPos(i), POT_W, POT_H)),
    ];
    const { w, h } = DECOR_INFO[kind];
    const free = (p: Pos) => { const a = rect(p, w, h); return !occupied.some((b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]); };
    const preferred: Pos[] = kind === "stone"
      ? Array.from({ length: 6 }, (_, i) => [0.1 + i * 0.16, 120 + i * 14])
      : kind === "fence" ? Array.from({ length: 6 }, (_, i) => [i * 0.2, 0])
      : kind === "flowerbed" ? [[0.03, 210], [0.97, 210], [0.03, 330], [0.97, 330]]
      : kind === "birdbath" ? [[0.3, 150], [0.7, 150]]
      : kind === "bench" ? [[0.5, 60], [0.2, 90]] : [[0.92, 30], [0.08, 30]];
    const scan: Pos[] = [];
    for (let y = 20; y <= Math.ceil(items.length / 3) * ROW_H + 400; y += 16) for (let fx = 0; fx <= 1; fx += 0.1) scan.push([fx, y]);
    const pos = [...preferred, ...scan].find(free) ?? preferred[0];
    saveDecor([...allDecor, { id: `${kind}-${Date.now().toString(36)}`, kind, pos }]);
  };
  const onDecorDrop = (id: string, fx: number, y: number) =>
    saveDecor(allDecor.map((d) => (d.id === id ? { ...d, pos: [Math.min(Math.max(fx, 0), 1), Math.max(0, Math.round(y))] } : d)));
  const removeDecor = (id: string) => saveDecor(allDecor.filter((d) => d.id !== id));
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
          {activeItems.length > 0 && <ShareGardenButton items={activeItems} layout={layout} decor={decor} season={season} />}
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
              {arranging ? "Press and hold a pot, then drag it anywhere on the grass. Tap Done when finished." : "Tap a pot to see its habit. Tap Arrange to move pots and add decorations."}
            </Text>
            <GardenScene items={items} layout={layout} decor={decor} arranging={arranging} season={season} minHeight={sceneMin}
              onDrop={onDrop} onOpen={(id) => router.push(`/habit/${id}`)} onDecorDrop={onDecorDrop} onDecorRemove={removeDecor} />
            {arranging && <Button testID="garden-tidy-button" label="Tidy into rows" icon="grid" variant="ghost" onPress={tidy} />}
            {arranging && <DecorTray earned={earned} decor={decor} onAdd={addDecor} />}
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
  empty: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  emptyText: { fontFamily: fonts.body, fontSize: 15, color: c.onSurfaceSecondary, textAlign: "center", maxWidth: 280 },
}));
