import { useRef, useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";

import { Plant } from "@/src/components/plant";
import { Button } from "@/src/components/ui";
import { formatLong, todayKey } from "@/src/data/dates";
import { Habit, speciesLabel, stageName } from "@/src/data/model";
import { fonts, makeStyles, radius, spacing } from "@/src/theme";

export const shareSupported = Platform.OS !== "web";

// Captures a view as a PNG and opens the system share sheet.
export function useShareCapture() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const share = async (ref: React.RefObject<any>, title = "Share your bloom") => {
    if (!shareSupported || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error("unavailable");
      const uri = await captureRef(ref, { format: "png", quality: 1, result: "tmpfile" });
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: title });
    } catch {
      setError("Couldn't create the image. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return { share, busy, error };
}

export function BloomCardBody({ habit, total }: { habit: Habit; total: number }) {
  const styles = useStyles();
  return (
    <>
      <View style={styles.halo}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <View key={i} style={[styles.petal, i % 3 === 0 ? styles.pink : i % 3 === 1 ? styles.yellow : styles.lav, { transform: [{ rotate: `${i * 45}deg` }, { translateY: -96 }] }]} />
        ))}
        <Plant species={habit.plantSpecies} stage={4} size={140} />
      </View>
      <Text style={styles.kicker}>{speciesLabel(habit.plantSpecies)} · {stageName(4, habit.plantSpecies)}</Text>
      <Text style={styles.name} numberOfLines={3}>{habit.name}</Text>
      <Text style={styles.meta}>{total} days tended · {formatLong(todayKey())}</Text>
      <Text style={styles.brand}>grown with Habit Bloom</Text>
    </>
  );
}

export function ShareBloomButton({ habit, total }: { habit: Habit; total: number }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const ref = useRef<any>(null);
  const { share, busy, error } = useShareCapture();
  return (
    <>
      <Button testID="share-bloom-button" label="Share bloom card" icon="share-2" variant="secondary" onPress={() => setOpen(true)} />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close share preview" />
        <View style={[styles.center, { paddingBottom: insets.bottom + spacing.lg }]} pointerEvents="box-none">
          <View ref={ref} collapsable={false} style={styles.card} testID="share-bloom-card">
            <BloomCardBody habit={habit} total={total} />
          </View>
          {!shareSupported && <Text style={styles.note}>Image sharing works in the Habit Bloom app on your phone.</Text>}
          {error && <Text style={styles.note}>{error}</Text>}
          <View style={styles.row}>
            <Button testID="share-bloom-close" label="Close" variant="secondary" onPress={() => setOpen(false)} style={{ flex: 1 }} />
            {shareSupported && <Button testID="share-bloom-confirm" label="Share" icon="share-2" loading={busy} onPress={() => share(ref)} style={{ flex: 1 }} />}
          </View>
        </View>
      </Modal>
    </>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { ...({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: "rgba(20,28,20,0.55)" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.md },
  card: { width: "100%", maxWidth: 340, backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.xl, alignItems: "center", gap: spacing.xs, borderWidth: 1.5, borderColor: c.accentYellow },
  halo: { width: 210, height: 210, borderRadius: 105, backgroundColor: c.surfaceTertiary, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  petal: { position: "absolute", width: 12, height: 18, borderRadius: 9 },
  pink: { backgroundColor: c.accentPink },
  yellow: { backgroundColor: c.accentYellow },
  lav: { backgroundColor: c.accentLavender },
  kicker: { fontFamily: fonts.body, fontSize: 12, color: c.muted, textTransform: "uppercase", letterSpacing: 1 },
  name: { fontFamily: fonts.display, fontSize: 26, color: c.onSurface, textAlign: "center" },
  meta: { fontFamily: fonts.body, fontSize: 14, color: c.onSurfaceSecondary },
  brand: { fontFamily: fonts.display, fontSize: 14, color: c.leafDark, marginTop: spacing.sm },
  note: { fontFamily: fonts.body, fontSize: 14, color: c.onSurfaceInverse, textAlign: "center", backgroundColor: c.surfaceInverse, borderRadius: radius.md, padding: spacing.sm },
  row: { flexDirection: "row", gap: spacing.md, width: "100%", maxWidth: 340 },
}));
