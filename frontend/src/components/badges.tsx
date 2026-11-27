import Feather from "@react-native-vector-icons/feather";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCelebration } from "@/src/components/celebration";
import { shareSupported, useShareCapture } from "@/src/components/share-bloom";
import { useToast } from "@/src/components/toast";
import { Button } from "@/src/components/ui";
import { Badge, BADGE_CATALOG, badgeEarnedDate, CATALOG_2_BADGES, computeBadges } from "@/src/data/badges";
import { formatLong } from "@/src/data/dates";
import { useApp } from "@/src/data/store";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function useBadges() {
  const { db, idx, today } = useApp();
  return useMemo(() => computeBadges(db, idx, today), [db, idx, today]);
}

// Gently announces newly earned badges once; forgets badges that are no longer earned (e.g. after undo/reset).
// On first run (new install, app update, or restore) existing badges are marked seen silently.
export function BadgeWatcher() {
  const { settings, updateSettings } = useApp();
  const toast = useToast();
  const badges = useBadges();
  const earned = badges.filter((b) => b.earned).map((b) => b.id);
  const key = earned.join(",");
  const seen = settings.badgesSeen;
  const { isOpen: celebrating } = useCelebration();
  useEffect(() => {
    const ids = key ? key.split(",") : [];
    if (!settings.badgesInitialized) {
      updateSettings({ badgesSeen: ids, badgesInitialized: true, badgeCatalog: BADGE_CATALOG });
      return;
    }
    if ((settings.badgeCatalog ?? 1) < BADGE_CATALOG) {
      const quiet = ids.filter((id) => CATALOG_2_BADGES.includes(id) && !seen.includes(id));
      updateSettings({ badgesSeen: [...seen, ...quiet], badgeCatalog: BADGE_CATALOG });
      return;
    }
    if (celebrating) return; // wait until the bloom celebration closes so the badge isn't hidden
    const fresh = ids.filter((id) => !seen.includes(id));
    const kept = seen.filter((id) => ids.includes(id));
    if (!fresh.length && kept.length === seen.length) return;
    if (fresh.length) {
      const titles = badges.filter((b) => fresh.includes(b.id)).map((b) => b.title).join(", ");
      toast.show(`${settings.userName ? `Lovely work, ${settings.userName}! ` : ""}New badge earned: ${titles}`, "badge");
    }
    updateSettings({ badgesSeen: [...kept, ...fresh] });
  }, [key, seen, celebrating, settings.badgesInitialized, settings.badgeCatalog]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function BadgeShowcase({ badge, onClose }: { badge: Badge; onClose: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db, today } = useApp();
  const ref = useRef<any>(null);
  const { share, busy, error } = useShareCapture();
  const date = useMemo(() => (badge.earned ? badgeEarnedDate(db, today, badge.id) : null), [badge, db, today]);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close badge" />
      <View style={[styles.center, { paddingBottom: insets.bottom + spacing.lg }]} pointerEvents="box-none">
        <View ref={ref} collapsable={false} style={[styles.showCard, badge.earned && styles.showEarned]} testID="badge-showcase">
          <View style={[styles.bigIcon, badge.earned ? styles.iconOn : styles.iconOff]}>
            <Feather name={(badge.earned ? badge.icon : "lock") as any} size={40} color={badge.earned ? colors.onWarning : colors.muted} />
          </View>
          <Text style={styles.kicker}>{badge.earned ? "Milestone earned" : "Milestone in progress"}</Text>
          <Text style={styles.showTitle}>{badge.title}</Text>
          <Text style={styles.showDesc}>{badge.desc}</Text>
          <Text testID="badge-showcase-date" style={styles.showDate}>
            {badge.earned ? (date ? `Earned on ${formatLong(date)}` : "Earned") : `${badge.value} of ${badge.target} so far · ${badge.target - badge.value} to go`}
          </Text>
          <Text style={styles.brand}>Habit Bloom</Text>
        </View>
        {badge.earned && !shareSupported && <Text style={styles.note}>Image sharing works in the Habit Bloom app on your phone.</Text>}
        {error && <Text style={styles.note}>{error}</Text>}
        <View style={styles.row}>
          <Button testID="badge-showcase-close" label="Close" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
          {badge.earned && shareSupported && (
            <Button testID="badge-showcase-share" label="Share" icon="share-2" loading={busy} onPress={() => share(ref)} style={{ flex: 1 }} />
          )}
        </View>
      </View>
    </Modal>
  );
}

export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState<Badge | null>(null);
  return (
    <View style={styles.grid}>
      {badges.map((b) => (
        <Pressable key={b.id} testID={`badge-${b.id}`} onPress={() => setOpen(b)} style={({ pressed }) => [styles.badge, b.earned && styles.earned, pressed && { opacity: 0.8 }]}
          accessibilityRole="button" accessibilityLabel={`${b.title}: ${b.earned ? "earned" : `locked, ${b.value} of ${b.target}`}. ${b.desc}. Tap for details`}>
          <View style={[styles.icon, b.earned ? styles.iconOn : styles.iconOff]}>
            <Feather name={(b.earned ? b.icon : "lock") as any} size={18} color={b.earned ? colors.onWarning : colors.muted} />
          </View>
          <Text style={styles.title} numberOfLines={1}>{b.title}</Text>
          <Text style={styles.desc} numberOfLines={2}>{b.desc}</Text>
          <Text testID={`badge-status-${b.id}`} style={[styles.status, b.earned && { color: colors.success }]}>
            {b.earned ? "Earned" : `${b.value} / ${b.target}`}
          </Text>
        </Pressable>
      ))}
      {open && <BadgeShowcase badge={open} onClose={() => setOpen(null)} />}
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
  backdrop: { ...({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: "rgba(20,28,20,0.55)" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.md },
  showCard: { width: "100%", maxWidth: 340, backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.xl, alignItems: "center", gap: spacing.xs, borderWidth: 1, borderColor: c.border },
  showEarned: { borderColor: c.accentYellow, borderWidth: 1.5 },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  kicker: { fontFamily: fonts.body, fontSize: 12, color: c.muted, textTransform: "uppercase", letterSpacing: 1 },
  showTitle: { fontFamily: fonts.display, fontSize: 28, color: c.onSurface, textAlign: "center" },
  showDesc: { fontFamily: fonts.body, fontSize: 15, color: c.onSurfaceSecondary, textAlign: "center" },
  showDate: { fontFamily: fonts.body, fontSize: 14, color: c.onSurface, marginTop: spacing.sm, textAlign: "center" },
  brand: { fontFamily: fonts.display, fontSize: 14, color: c.leafDark, marginTop: spacing.sm },
  note: { fontFamily: fonts.body, fontSize: 14, color: c.onSurfaceInverse, textAlign: "center", backgroundColor: c.surfaceInverse, borderRadius: radius.md, padding: spacing.sm },
  row: { flexDirection: "row", gap: spacing.md, width: "100%", maxWidth: 340 },
}));
