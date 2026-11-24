import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, G, Line, Path } from "react-native-svg";

import { useTheme } from "@/src/theme";

export type Season = "spring" | "summer" | "autumn" | "winter";

export function seasonFor(date: Date, hemisphere: "north" | "south"): Season {
  const m = (date.getMonth() + (hemisphere === "south" ? 6 : 0)) % 12;
  return m >= 2 && m <= 4 ? "spring" : m >= 5 && m <= 7 ? "summer" : m >= 8 && m <= 10 ? "autumn" : "winter";
}

export const SEASON_COPY: Record<Season, { label: string; line: string; icon: string }> = {
  spring: { label: "Spring garden", line: "Blossoms are opening.", icon: "feather" },
  summer: { label: "Summer garden", line: "Long, golden days.", icon: "sun" },
  autumn: { label: "Autumn garden", line: "Leaves are turning.", icon: "wind" },
  winter: { label: "Winter garden", line: "A quiet, resting season.", icon: "cloud-snow" },
};

// Deterministic scatter so the backdrop never jumps between renders.
const SPOTS = [[8, 12, 1], [30, 6, 0.8], [62, 10, 1.1], [88, 18, 0.9], [18, 34, 0.7], [76, 40, 1], [46, 28, 0.6], [6, 58, 1], [92, 62, 0.8], [36, 70, 0.7], [64, 84, 1.1], [14, 92, 0.9], [84, 100, 0.7], [48, 112, 0.9], [22, 130, 1], [74, 140, 0.8], [8, 160, 0.7], [56, 170, 1], [90, 186, 0.9], [30, 192, 0.8]];

function Shape({ season, x, y, s, i, c }: { season: Season; x: number; y: number; s: number; i: number; c: ReturnType<typeof useTheme>["colors"] }) {
  const t = `translate(${x} ${y}) scale(${s}) rotate(${(i * 47) % 360})`;
  if (season === "spring") {
    return (
      <G transform={t}>
        {[0, 72, 144, 216, 288].map((r) => <Circle key={r} cx={0} cy={-2.2} r={1.8} fill={c.accentPink} transform={`rotate(${r})`} />)}
        <Circle r={1} fill={c.accentYellow} />
      </G>
    );
  }
  if (season === "summer") {
    return i % 3 === 0
      ? <G transform={t}><Circle r={2.2} fill={c.accentYellow} />{[0, 60, 120, 180, 240, 300].map((r) => <Line key={r} x1={0} y1={-3.2} x2={0} y2={-4.6} stroke={c.accentYellow} strokeWidth={0.7} transform={`rotate(${r})`} />)}</G>
      : <G transform={t}><Path d="M0 0 Q2 -2.5 4 0 Q2 2.5 0 0" fill={c.leaf} /></G>;
  }
  if (season === "autumn") {
    return <G transform={t}><Path d="M0 0 Q3 -3 6 0 Q3 3 0 0" fill={i % 2 ? c.potClay : c.accentYellow} /><Line x1={-1} y1={0} x2={5} y2={0} stroke={c.soil} strokeWidth={0.3} /></G>;
  }
  return (
    <G transform={t}>
      {[0, 60, 120].map((r) => <Line key={r} x1={-3} y1={0} x2={3} y2={0} stroke={c.accentLavender} strokeWidth={0.6} strokeLinecap="round" transform={`rotate(${r})`} />)}
    </G>
  );
}

export function SeasonBackdrop({ season }: { season: Season }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const drift = useSharedValue(0);
  useEffect(() => {
    if (!reduced) drift.value = withRepeat(withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, drift]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: drift.value * 8 }, { translateX: drift.value * 3 }] }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, anim]} testID={`season-backdrop-${season}`}>
      <Svg width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice" opacity={0.35}>
        {SPOTS.map(([x, y, s], i) => <Shape key={i} season={season} x={x} y={y} s={s} i={i} c={colors} />)}
      </Svg>
    </Animated.View>
  );
}
