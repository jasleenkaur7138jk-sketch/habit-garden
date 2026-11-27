import Feather from "@react-native-vector-icons/feather";
import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GardenScene, SceneItem } from "@/src/components/garden-scene";
import { type Season } from "@/src/components/season-backdrop";
import { shareSupported, useShareCapture } from "@/src/components/share-bloom";
import { Button } from "@/src/components/ui";
import { formatLong, todayKey } from "@/src/data/dates";
import { Decor, Layout } from "@/src/data/garden";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const noop = () => {};

// Shares a picture of the whole decorated garden. Habit names are left out so the picture stays private.
export function ShareGardenButton({ items, layout, decor, season }: { items: SceneItem[]; layout: Layout; decor: Decor[]; season: Season }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const ref = useRef<any>(null);
  const { share, busy, error } = useShareCapture();
  return (
    <>
      <Pressable testID="garden-share-button" accessibilityRole="button" accessibilityLabel="Share a picture of your garden"
        onPress={() => setOpen(true)} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}>
        <Feather name="share-2" size={18} color={colors.onSurface} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close share preview" />
          <View style={[styles.center, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg }]} pointerEvents="box-none">
            <ScrollView style={styles.scroll} contentContainerStyle={{ flexGrow: 0 }}>
              <View ref={ref} collapsable={false} style={styles.card} testID="share-garden-card">
                <Text style={styles.title}>My Habit Bloom garden</Text>
                <Text style={styles.meta}>{items.length} plant{items.length === 1 ? "" : "s"} growing · {formatLong(todayKey())}</Text>
                <GardenScene items={items} layout={layout} decor={decor} arranging={false} season={season} minHeight={0} labels={false}
                  onDrop={noop} onOpen={noop} onDecorDrop={noop} onDecorRemove={noop} />
                <Text style={styles.brand}>grown with Habit Bloom</Text>
              </View>
            </ScrollView>
            {!shareSupported && <Text style={styles.note}>Image sharing works in the Habit Bloom app on your phone.</Text>}
            {error && <Text style={styles.note}>{error}</Text>}
            <View style={styles.row}>
              <Button testID="share-garden-close" label="Close" variant="secondary" onPress={() => setOpen(false)} style={{ flex: 1 }} />
              {shareSupported && <Button testID="share-garden-confirm" label="Share" icon="share-2" loading={busy} onPress={() => share(ref, "Share your garden")} style={{ flex: 1 }} />}
            </View>
          </View>
        </GestureHandlerRootView>
      </Modal>
    </>
  );
}

const useStyles = makeStyles((c) => ({
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center" },
  backdrop: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(20,28,20,0.55)" },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: spacing.lg, gap: spacing.md },
  scroll: { flexGrow: 0, maxHeight: "80%" },
  card: { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  title: { fontFamily: fonts.display, fontSize: 22, color: c.onSurface, textAlign: "center" },
  meta: { fontFamily: fonts.body, fontSize: 13, color: c.muted, textAlign: "center" },
  brand: { fontFamily: fonts.display, fontSize: 14, color: c.brandPrimary, textAlign: "center" },
  note: { fontFamily: fonts.body, fontSize: 14, color: c.onSurfaceInverse, textAlign: "center", backgroundColor: c.surfaceInverse, borderRadius: radius.md, padding: spacing.sm },
  row: { flexDirection: "row", gap: spacing.md },
}));
