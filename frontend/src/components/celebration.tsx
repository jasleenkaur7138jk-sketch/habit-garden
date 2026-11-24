import * as Haptics from "expo-haptics";
import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import Animated, { FadeIn, useReducedMotion, ZoomIn } from "react-native-reanimated";

import { Plant } from "@/src/components/plant";
import { shareSupported, useShareCapture } from "@/src/components/share-bloom";
import { Button } from "@/src/components/ui";
import { Habit, speciesLabel, stageName } from "@/src/data/model";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const Ctx = createContext<{ celebrate: (h: Habit) => void; dismiss: () => void; isOpen: boolean }>({ celebrate: () => {}, dismiss: () => {}, isOpen: false });
export const useCelebration = () => useContext(Ctx);

export function CelebrationProvider({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [habit, setHabit] = useState<Habit | null>(null);
  const [armed, setArmed] = useState(false);
  const shotRef = useRef<any>(null);
  const { share, busy, error } = useShareCapture();

  const celebrate = useCallback((h: Habit) => {
    setHabit(h);
    setArmed(false);
    setTimeout(() => setArmed(true), 700); // ignore the second tap of a quick double-tap
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  return (
    <Ctx.Provider value={{ celebrate, dismiss: () => setHabit(null), isOpen: !!habit }}>
      {children}
      <Modal visible={!!habit} transparent animationType="fade" onRequestClose={() => setHabit(null)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => armed && setHabit(null)} accessibilityLabel="Close celebration" />
        {habit && (
          <View style={styles.center} pointerEvents="box-none">
            <Animated.View entering={reduced ? undefined : ZoomIn.springify().damping(14)} style={styles.card} testID="bloom-celebration">
              <View ref={shotRef} collapsable={false} style={styles.shot}>
              <View style={styles.halo}>
                {!reduced && [0, 1, 2, 3, 4, 5].map((i) => (
                  <Animated.View key={i} entering={FadeIn.delay(250 + i * 90).duration(500)}
                    style={[styles.petal, { backgroundColor: [colors.accentPink, colors.accentYellow, colors.accentLavender][i % 3], transform: [{ rotate: `${i * 60}deg` }, { translateY: -92 }] }]} />
                ))}
                <Plant species={habit.plantSpecies} stage={4} size={130} />
              </View>
              <Text style={styles.kicker}>Achievement unlocked</Text>
              <Text style={styles.title}>{stageName(4, habit.plantSpecies)}!</Text>
              <Text style={styles.body}>
                Your {speciesLabel(habit.plantSpecies).toLowerCase()} for “{habit.name}” has reached full growth after 15 completions. It stays mature in your garden for good.
              </Text>
              </View>
              {error && <Text style={styles.body}>{error}</Text>}
              <Button testID="bloom-celebration-close" label="Wonderful" onPress={() => setHabit(null)} style={{ alignSelf: "stretch" }} />
              {shareSupported && (
                <Button testID="bloom-celebration-share" label="Share this bloom" icon="share-2" variant="secondary" loading={busy} onPress={() => share(shotRef)} style={{ alignSelf: "stretch" }} />
              )}
            </Animated.View>
          </View>
        )}
      </Modal>
    </Ctx.Provider>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { ...({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: "rgba(20,28,20,0.55)" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  card: { width: "100%", maxWidth: 360, backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.xl, alignItems: "center", gap: spacing.sm, borderWidth: 1.5, borderColor: c.accentYellow },
  shot: { alignItems: "center", gap: spacing.sm, backgroundColor: c.surface, paddingVertical: spacing.sm, alignSelf: "stretch" },
  halo: { width: 200, height: 200, borderRadius: 100, backgroundColor: c.surfaceTertiary, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  petal: { position: "absolute", width: 12, height: 18, borderRadius: 9 },
  kicker: { fontFamily: fonts.body, fontSize: 12, color: c.muted, textTransform: "uppercase", letterSpacing: 1 },
  title: { fontFamily: fonts.display, fontSize: 30, color: c.onSurface },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: c.onSurfaceSecondary, textAlign: "center", marginBottom: spacing.sm },
}));
