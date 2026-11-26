import Feather from "@react-native-vector-icons/feather";
import { Pressable, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { Decor, DECOR_INFO, DECOR_ORDER, DecorKind, decorSvg, isUnlocked } from "@/src/data/garden";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

// Shown while arranging: decorations unlock with badges and can be added to the garden.
export function DecorTray({ earned, decor, onAdd }: { earned: number; decor: Decor[]; onAdd: (kind: DecorKind) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View testID="decor-tray" style={styles.tray}>
      <Text style={styles.title}>Decorations</Text>
      <Text style={styles.sub}>Every 2 badges unlocks something new. You have {earned} badge{earned === 1 ? "" : "s"}.</Text>
      {DECOR_ORDER.map((k) => {
        const info = DECOR_INFO[k];
        const count = decor.filter((d) => d.kind === k).length;
        const unlocked = isUnlocked(k, earned);
        const full = count >= info.max;
        const status = !unlocked ? `Unlocks at ${info.badges} badges` : info.max > 1 ? `${count} of ${info.max} placed` : full ? "In your garden" : "Ready to place";
        return (
          <Pressable key={k} testID={`decor-add-${k}`} disabled={!unlocked || full} onPress={() => onAdd(k)}
            accessibilityRole="button" accessibilityState={{ disabled: !unlocked || full }} accessibilityLabel={`${info.label}. ${status}`}
            style={({ pressed }) => [styles.row, !unlocked && styles.locked, pressed && styles.pressed]}>
            <View style={styles.thumb}><SvgXml xml={decorSvg(k, colors)} width={info.w * 0.55} height={info.h * 0.55} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{info.label}</Text>
              <Text testID={`decor-status-${k}`} style={styles.meta}>{status}</Text>
            </View>
            <Feather name={!unlocked ? "lock" : full ? "check" : "plus"} size={18} color={unlocked && !full ? colors.brandPrimary : colors.muted} />
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  tray: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, padding: spacing.md, gap: spacing.sm },
  title: { fontFamily: fonts.display, fontSize: 18, color: c.onSurface },
  sub: { fontFamily: fonts.body, fontSize: 13, color: c.muted },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.sm, borderRadius: radius.md, backgroundColor: c.surface },
  locked: { opacity: 0.65 },
  pressed: { opacity: 0.8 },
  thumb: { width: 56, height: 44, alignItems: "center", justifyContent: "center" },
  name: { fontFamily: fonts.body, fontSize: 15, fontWeight: "500", color: c.onSurface },
  meta: { fontFamily: fonts.body, fontSize: 12, color: c.muted },
}));
