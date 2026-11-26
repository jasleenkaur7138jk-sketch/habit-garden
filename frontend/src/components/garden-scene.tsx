import Feather from "@react-native-vector-icons/feather";
import { ReactNode, useEffect, useState } from "react";
import { LayoutChangeEvent, Pressable, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing, runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Ellipse, G, Path, Rect, SvgXml } from "react-native-svg";

import { Plant } from "@/src/components/plant";
import { SeasonBackdrop, type Season } from "@/src/components/season-backdrop";
import { Decor, DECOR_INFO, decorSvg, defaultPos, GROUND_TOP, Layout, Pos, POT_H, POT_W, ROW_H, SKY } from "@/src/data/garden";
import { HabitIdx, HabitStats, speciesLabel, stageName } from "@/src/data/model";
import { fonts, makeStyles, radius, useTheme } from "@/src/theme";

export interface SceneItem { ix: HabitIdx; s: HabitStats }

function Bee({ w, delay, top, reduced }: { w: number; delay: number; top: number; reduced: boolean }) {
  const { colors: c } = useTheme();
  const x = useSharedValue(0);
  const bob = useSharedValue(0);
  const dir = useSharedValue(1);
  useEffect(() => {
    if (reduced || !w) return;
    x.value = withDelay(delay, withRepeat(withTiming(1, { duration: 9000 + delay * 2, easing: Easing.inOut(Easing.sin) }), -1, true));
    bob.value = withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0, { duration: 450 })), -1, true);
  }, [reduced, w, delay, x, bob]);
  // Face the way the bee is flying.
  useAnimatedReaction(() => x.value, (cur, prev) => {
    if (prev !== null && cur !== prev) dir.value = cur > prev ? 1 : -1;
  });
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: 12 + x.value * (w - 60) },
      { translateY: top + Math.sin(x.value * Math.PI * 4) * 18 + bob.value * 4 },
      { scaleX: dir.value },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0 }, style]}>
      <Svg width={30} height={24} viewBox="0 0 30 24">
        <Ellipse cx={12} cy={6} rx={6} ry={5} fill={c.surface} opacity={0.85} />
        <Ellipse cx={19} cy={6} rx={5} ry={4} fill={c.surface} opacity={0.7} />
        <Ellipse cx={15} cy={15} rx={9} ry={6.5} fill={c.accentYellow} />
        <Rect x={11} y={9} width={2.6} height={12} fill={c.soil} rx={1} />
        <Rect x={16.5} y={9} width={2.6} height={12} fill={c.soil} rx={1} />
        <Circle cx={23.5} cy={14} r={1.3} fill={c.soil} />
      </Svg>
    </Animated.View>
  );
}

// Anything that can be picked up (press and hold) and dropped on the grass while arranging.
function Draggable({ pos, w, h, width, height, arranging, z, minY = 0, onDrop, children }: {
  pos: Pos; w: number; h: number; width: number; height: number; arranging: boolean; z: number; minY?: number;
  onDrop: (fx: number, y: number) => void; children: ReactNode;
}) {
  const freeW = Math.max(1, width - w);
  const freeH = Math.max(1, height - GROUND_TOP - h);
  const yPx = Math.min(Math.max(pos[1], minY), freeH);
  const tx = useSharedValue(pos[0] * freeW);
  const ty = useSharedValue(GROUND_TOP + yPx);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const lifted = useSharedValue(0);
  useEffect(() => {
    tx.value = pos[0] * freeW;
    ty.value = GROUND_TOP + yPx;
  }, [pos, freeW, yPx, tx, ty]);
  const pan = Gesture.Pan()
    .enabled(arranging)
    .activateAfterLongPress(220) // press-and-hold to pick up, so the garden can still scroll
    .onStart(() => {
      sx.value = tx.value;
      sy.value = ty.value;
      lifted.value = withTiming(1, { duration: 120 });
    })
    .onUpdate((e) => {
      tx.value = Math.min(Math.max(sx.value + e.translationX, 0), freeW);
      ty.value = Math.min(Math.max(sy.value + e.translationY, GROUND_TOP + minY), GROUND_TOP + freeH);
    })
    .onEnd(() => {
      runOnJS(onDrop)(tx.value / freeW, ty.value - GROUND_TOP); // only after a real drag
    })
    .onFinalize(() => {
      lifted.value = withTiming(0, { duration: 160 });
    });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: 1 + lifted.value * 0.08 }],
    zIndex: lifted.value > 0 ? 20 : z,
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: w }, style]}>{children}</Animated.View>
    </GestureDetector>
  );
}

function PotBody({ item, arranging, labels, onOpen }: { item: SceneItem; arranging: boolean; labels: boolean; onOpen: (id: string) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const h = item.ix.habit;
  const grown = item.s.stage === 4;
  return (
    <Pressable testID={`garden-plant-${h.id}`} onPress={() => onOpen(h.id)} disabled={arranging} style={styles.potInner}
      accessibilityRole="button"
      accessibilityLabel={`${h.name}, ${speciesLabel(h.plantSpecies)}, ${stageName(item.s.stage, h.plantSpecies)}, ${item.s.total} completions${item.s.drooping ? ", drooping" : ""}`}>
      {grown && <View style={styles.award}><Feather name="award" size={12} color={colors.onWarning} /></View>}
      {arranging && <View style={styles.move}><Feather name="move" size={12} color={colors.onSurfaceInverse} /></View>}
      <View style={styles.shadow} />
      <Plant species={h.plantSpecies} stage={item.s.stage} drooping={item.s.drooping} size={76} />
      {labels && (
        <View style={[styles.sign, grown && styles.signGrown]}>
          <Text style={styles.signName} numberOfLines={3}>{h.name}</Text>
          <Text style={styles.signMeta} numberOfLines={2}>{speciesLabel(h.plantSpecies)} · {stageName(item.s.stage, h.plantSpecies)}</Text>
        </View>
      )}
    </Pressable>
  );
}

function DecorBody({ d, arranging, onRemove }: { d: Decor; arranging: boolean; onRemove: (id: string) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const info = DECOR_INFO[d.kind];
  return (
    <View testID={`garden-decor-${d.id}`} accessibilityLabel={info.label}>
      <SvgXml xml={decorSvg(d.kind, colors)} width={info.w} height={info.h} />
      {arranging && (
        <Pressable testID={`garden-decor-remove-${d.id}`} onPress={() => onRemove(d.id)} hitSlop={12} style={styles.remove}
          accessibilityRole="button" accessibilityLabel={`Remove ${info.label.toLowerCase()}`}>
          <Feather name="x" size={12} color={colors.onSurfaceInverse} />
        </Pressable>
      )}
    </View>
  );
}

export function GardenScene({ items, layout, decor, arranging, season, minHeight, labels = true, onDrop, onOpen, onDecorDrop, onDecorRemove }: {
  items: SceneItem[]; layout: Layout; decor: Decor[]; arranging: boolean; season: Season; minHeight: number; labels?: boolean;
  onDrop: (id: string, fx: number, y: number) => void; onOpen: (id: string) => void;
  onDecorDrop: (id: string, fx: number, y: number) => void; onDecorRemove: (id: string) => void;
}) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const rows = Math.max(1, Math.ceil(items.length / 3));
  const posOf = (id: string, i: number) => layout[id] ?? defaultPos(i);
  const bottoms = [...items.map((it, i) => posOf(it.ix.habit.id, i)[1] + POT_H), ...decor.map((d) => d.pos[1] + DECOR_INFO[d.kind].h)];
  const height = Math.max(minHeight, SKY + rows * ROW_H + 68, GROUND_TOP + Math.max(0, ...bottoms) + 20);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const tufts = Array.from({ length: 26 }, (_, i) => [((i * 37) % 100) / 100, ((i * 53) % 100) / 100, i]);

  return (
    <View testID="garden-scene" style={[styles.scene, { height }]} onLayout={onLayout}>
      <View style={[styles.sky, { height: SKY + 20 }]}>
        <SeasonBackdrop season={season} />
      </View>
      {width > 0 && (
        <Svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }} pointerEvents="none">
          <Circle cx={width - 46} cy={34} r={18} fill={c.accentYellow} opacity={0.55} />
          <Path d={`M0 ${SKY + 10} Q ${width * 0.25} ${SKY - 26} ${width * 0.55} ${SKY + 4} T ${width} ${SKY - 6} L ${width} ${height} L 0 ${height} Z`} fill={c.sage} />
          <Path d={`M0 ${SKY + 30} Q ${width * 0.35} ${SKY + 6} ${width * 0.7} ${SKY + 26} T ${width} ${SKY + 22} L ${width} ${height} L 0 ${height} Z`} fill={c.leaf} opacity={0.55} />
          {tufts.map(([fx, fy, i]) => {
            const x = fx * width;
            const y = SKY + 40 + fy * (height - SKY - 60);
            return (
              <G key={i}>
                <Path d={`M${x} ${y} l-3 -9 M${x} ${y} l0 -11 M${x} ${y} l3 -9`} stroke={c.leafDark} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
                {i % 5 === 0 && <Circle cx={x + 6} cy={y - 4} r={2.4} fill={i % 2 ? c.accentPink : c.accentYellow} />}
              </G>
            );
          })}
          <Path d={`M ${width * 0.08} ${height} C ${width * 0.3} ${height - 70}, ${width * 0.6} ${height - 30}, ${width * 0.75} ${SKY + 40}`} stroke={c.surfaceTertiary} strokeWidth={14} fill="none" opacity={0.35} strokeLinecap="round" />
        </Svg>
      )}
      {width > 0 && decor.map((d) => (
        <Draggable key={d.id} pos={d.pos} w={DECOR_INFO[d.kind].w} h={DECOR_INFO[d.kind].h} width={width} height={height}
          arranging={arranging} z={0} minY={Math.max(0, SKY + 14 - DECOR_INFO[d.kind].h - GROUND_TOP)} onDrop={(fx, y) => onDecorDrop(d.id, fx, y)}>
          <DecorBody d={d} arranging={arranging} onRemove={onDecorRemove} />
        </Draggable>
      ))}
      {width > 0 && items.map((it, i) => (
        <Draggable key={it.ix.habit.id} pos={posOf(it.ix.habit.id, i)} w={POT_W} h={POT_H} width={width} height={height}
          arranging={arranging} z={1} onDrop={(fx, y) => onDrop(it.ix.habit.id, fx, y)}>
          <PotBody item={it} arranging={arranging} labels={labels} onOpen={onOpen} />
        </Draggable>
      ))}
      {width > 0 && [0, 1, 2].map((b) => <Bee key={b} w={width} delay={b * 1700} top={SKY + 30 + b * ((height - SKY - 120) / 3)} reduced={reduced} />)}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  scene: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: c.leaf },
  sky: { position: "absolute", left: 0, right: 0, top: 0, backgroundColor: c.brandTertiary, overflow: "hidden" },
  potInner: { alignItems: "center" },
  shadow: { position: "absolute", top: 80, width: 64, height: 12, borderRadius: 6, backgroundColor: c.leafDark, opacity: 0.35 },
  award: { position: "absolute", right: 8, top: 0, zIndex: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: c.warning, alignItems: "center", justifyContent: "center" },
  move: { position: "absolute", left: 8, top: 0, zIndex: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  remove: { position: "absolute", right: -8, top: -8, width: 22, height: 22, borderRadius: 11, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  sign: { marginTop: -4, width: POT_W - 4, backgroundColor: c.surface, borderRadius: radius.sm + 2, borderWidth: 1.5, borderColor: c.soil, paddingHorizontal: 5, paddingVertical: 4, alignItems: "center" },
  signGrown: { borderColor: c.accentYellow },
  signName: { fontFamily: fonts.body, fontSize: 12, fontWeight: "500", color: c.onSurface, textAlign: "center" },
  signMeta: { fontFamily: fonts.body, fontSize: 10, color: c.muted, textAlign: "center" },
}));
