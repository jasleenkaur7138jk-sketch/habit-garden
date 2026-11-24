import Feather from "@react-native-vector-icons/feather";
import { useEffect, useMemo } from "react";
import { Text, View } from "react-native";

import { useCelebration } from "@/src/components/celebration";
import { useToast } from "@/src/components/toast";
import { Badge, computeBadges } from "@/src/data/badges";
import { useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function useBadges() {
  const { db, idx, today } = useApp();
  return useMemo(() => computeBadges(db, idx, today), [db, idx, today]);
}

// Gently announces newly earned badges once; forgets badges that are no longer earned (e.g. after undo/reset).
export function BadgeWatcher() {
  const { settings, updateSettings } = useApp();
  const toast = useToast();
  const badges = useBadges();
  const earned = badges.filter((b) => b.earned).map((b) => b.id);
  const key = earned.join(",");
  const seen = settings.badgesSeen;
  const { isOpen: celebrating } = useCelebration();
  useEffect(() => {
    if (celebrating) return; // wait until the bloom celebration closes so the badge isn't hidden
    const ids = key ? key.split(",") : [];
    const fresh = ids.filter((id) => !seen.includes(id));
    const kept = seen.filter((id) => ids.includes(id));
    if (!fresh.length && kept.length === seen.length) return;
    if (fresh.length) {
      const titles = badges.filter((b) => fresh.includes(b.id)).map((b) => b.title).join(", ");
      toast.show(`New badge earned: ${titles}`, "badge");
    }
    updateSettings({ badgesSeen: [...kept, ...fresh] });
  }, [key, seen, celebrating]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.grid}>
      {badges.map((b) => (
        <View key={b.id} testID={`badge-${b.id}`} style={[styles.badge, b.earned && styles.earned]}
          accessibilityLabel={`${b.title}: ${b.earned ? "earned" : `locked, ${b.value} of ${b.target}`}. ${b.desc}`}>
          <View style={[styles.icon, b.earned ? styles.iconOn : styles.iconOff]}>
            <Feather name={(b.earned ? b.icon : "lock") as any} size={18} color={b.earned ? colors.onWarning : colors.muted} />
          </View>
          <Text style={styles.title} numberOfLines={1}>{b.title}</Text>
          <Text style={styles.desc} numberOfLines={2}>{b.desc}</Text>
          <Text testID={`badge-status-${b.id}`} style={[styles.status, b.earned && { color: colors.success }]}>
            {b.earned ? "Earned" : `${b.value} / ${b.target}`}
          </Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  badge: { flexBasis: "47%", flexGrow: 1, backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.md, gap: 2, borderWidth: 1, borderColor: c.border },
  earned: { borderColor: c.accentYellow, borderWidth: 1.5 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", marginBottom: spacing.xs },
  iconOn: { backgroundColor: c.warning },
  iconOff: { borderWidth: 1.5, borderStyle: "dashed", borderColor: c.borderStrong },
  title: { fontFamily: fonts.body, fontSize: 14, fontWeight: "500", color: c.onSurface },
  desc: { fontFamily: fonts.body, fontSize: 12, color: c.muted, lineHeight: 16 },
  status: { fontFamily: fonts.body, fontSize: 12, color: c.onSurfaceSecondary, marginTop: 2 },
}));
