import Feather from "@react-native-vector-icons/feather";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Plant } from "@/src/components/plant";
import { SEASON_COPY, SeasonBackdrop, seasonFor } from "@/src/components/season-backdrop";
import { Button, Chip } from "@/src/components/ui";
import { fromKey } from "@/src/data/dates";
import { habitStats, speciesLabel, Status, stageName } from "@/src/data/model";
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
  const { idx, today, settings } = useApp();
  const [filter, setFilter] = useState<Status>("active");
  const list = idx.filter((ix) => ix.habit.currentStatus === filter);
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const bloomed = idx.filter((ix) => ix.done.size >= 15).length;
  const season = seasonFor(fromKey(today), settings.hemisphere ?? "north");
  const sc = SEASON_COPY[season];

  return (
    <View style={styles.screen}>
      <SeasonBackdrop season={season} />
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>Your garden</Text>
        <Text style={styles.sub}>{idx.length} plant{idx.length === 1 ? "" : "s"} · {bloomed} fully grown or in bloom</Text>
        <View style={styles.season} testID="garden-season">
          <Feather name={sc.icon as any} size={14} color={colors.onBrandTertiary} />
          <Text style={styles.seasonText}>{sc.label} · {sc.line}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
          {FILTERS.map((f) => (
            <Chip key={f.key} testID={`garden-filter-${f.key}`} label={`${f.label} (${idx.filter((ix) => ix.habit.currentStatus === f.key).length})`}
              selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        testID="garden-grid"
        data={list}
        keyExtractor={(ix) => ix.habit.id}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing.md }}
        contentContainerStyle={[styles.grid, { paddingBottom: bottomChrome + spacing.xl }]}
        ListEmptyComponent={
          <View testID="garden-empty" style={styles.empty}>
            <Plant species="bonsai" stage={0} size={90} />
            <Text style={styles.emptyText}>
              {filter === "active" ? "Time to sow some seeds." : filter === "paused" ? "No paused habits. Paused plants rest here safely." : "No archived habits. Archived plants keep their growth here."}
            </Text>
            {filter === "active" && <Button testID="garden-add-habit" label="Plant a habit" icon="plus" onPress={() => router.push("/habit/new")} />}
          </View>
        }
        renderItem={({ item }) => {
          const s = habitStats(item, today);
          const grown = s.stage === 4;
          return (
            <Pressable testID={`garden-plant-${item.habit.id}`} onPress={() => router.push(`/habit/${item.habit.id}`)} style={[styles.card, grown && styles.cardGrown]}
              accessibilityLabel={`${item.habit.name}, ${speciesLabel(item.habit.plantSpecies)}, ${stageName(s.stage, item.habit.plantSpecies)}, ${s.total} completions${s.drooping ? ", drooping" : ""}`}>
              {grown && (
                <View style={styles.badge}>
                  <Feather name="award" size={12} color={colors.onWarning} />
                  <Text style={styles.badgeText}>{stageName(4, item.habit.plantSpecies)}</Text>
                </View>
              )}
              <View style={styles.shelf}>
                <Plant species={item.habit.plantSpecies} stage={s.stage} drooping={s.drooping} size={88} />
              </View>
              <Text style={styles.name} numberOfLines={2}>{item.habit.name}</Text>
              <Text style={styles.meta}>{speciesLabel(item.habit.plantSpecies)} · {stageName(s.stage, item.habit.plantSpecies)}</Text>
              <Text style={styles.meta}>{s.total} completions{s.drooping ? " · drooping" : ""}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: spacing.lg },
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
