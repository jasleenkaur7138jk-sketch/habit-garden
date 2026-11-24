import React from "react";
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from "react-native-svg";

import type { Species } from "@/src/data/model";
import { useTheme } from "@/src/theme";

const Leaf = ({ x, y, a, l, fill, w = 0.35 }: { x: number; y: number; a: number; l: number; fill: string; w?: number }) => (
  <Path d={`M0 0 Q${l / 2} ${-l * w} ${l} 0 Q${l / 2} ${l * w} 0 0`} fill={fill} transform={`translate(${x} ${y}) rotate(${a})`} />
);

export function Plant({ species, stage, drooping = false, size = 120, testID }: { species: Species; stage: number; drooping?: boolean; size?: number; testID?: string }) {
  const { colors: c } = useTheme();
  const leaf = drooping ? c.sage : c.leaf;
  const leafDark = drooping ? c.muted : c.leafDark;
  const stem = drooping ? c.sage : c.stem;
  let body: React.ReactNode = null;

  if (stage === 1) {
    body = (
      <G>
        <Line x1={50} y1={83} x2={50} y2={68} stroke={stem} strokeWidth={2.5} strokeLinecap="round" />
        <Leaf x={50} y={70} a={-150} l={12} fill={leaf} w={0.45} />
        <Leaf x={50} y={70} a={-30} l={12} fill={leafDark} w={0.45} />
      </G>
    );
  } else if (stage >= 2 && species === "sunflower") {
    const top = stage === 2 ? 50 : 34;
    body = (
      <G>
        <Line x1={50} y1={83} x2={50} y2={top} stroke={stem} strokeWidth={3} strokeLinecap="round" />
        <Leaf x={50} y={72} a={-160} l={17} fill={leaf} w={0.4} />
        <Leaf x={50} y={63} a={-20} l={17} fill={leafDark} w={0.4} />
        {stage >= 3 && <Leaf x={50} y={52} a={-155} l={14} fill={leaf} w={0.4} />}
        {stage === 3 && <Circle cx={50} cy={top - 3} r={6} fill={leafDark} />}
        {stage === 4 && (
          <G>
            {Array.from({ length: 12 }).map((_, i) => (
              <Ellipse key={i} cx={50} cy={top - 13} rx={3.6} ry={8} fill={c.accentYellow} transform={`rotate(${i * 30} 50 ${top - 3})`} />
            ))}
            <Circle cx={50} cy={top - 3} r={7} fill={c.soil} />
          </G>
        )}
      </G>
    );
  } else if (stage >= 2 && species === "lavender") {
    const s = stage === 2 ? 60 : stage === 3 ? 44 : 36;
    const tips = [[38, s + 5], [50, s], [62, s + 5]];
    body = (
      <G>
        {tips.map(([x, y], i) => (
          <Path key={i} d={`M50 83 Q${(50 + x) / 2} ${(83 + y) / 2 + 6} ${x} ${y}`} stroke={stem} strokeWidth={2} fill="none" strokeLinecap="round" />
        ))}
        <Leaf x={50} y={80} a={-140} l={15} fill={leaf} w={0.15} />
        <Leaf x={50} y={80} a={-40} l={15} fill={leafDark} w={0.15} />
        <Leaf x={50} y={78} a={-115} l={12} fill={leaf} w={0.15} />
        {stage >= 3 && tips.map(([x, y], i) =>
          Array.from({ length: stage === 4 ? 6 : 3 }).map((_, j) => (
            <Ellipse key={`${i}-${j}`} cx={x} cy={y + j * 3.2} rx={stage === 4 ? 2.6 : 1.8} ry={stage === 4 ? 3.4 : 2.2} fill={c.accentLavender} opacity={stage === 4 ? 1 : 0.75} />
          )),
        )}
      </G>
    );
  } else if (stage >= 2 && species === "succulent") {
    const n = stage === 2 ? 5 : stage === 3 ? 7 : 9;
    const L = stage === 2 ? 15 : stage === 3 ? 19 : 23;
    const stalkTop = stage === 3 ? 54 : 46;
    body = (
      <G>
        {stage >= 3 && <Line x1={50} y1={80} x2={50} y2={stalkTop} stroke={stem} strokeWidth={2} strokeLinecap="round" />}
        {Array.from({ length: n }).map((_, i) => (
          <Leaf key={i} x={50} y={81} a={-165 + (150 / (n - 1)) * i} l={L} fill={i % 2 ? leaf : leafDark} w={0.42} />
        ))}
        {stage >= 3 && Array.from({ length: stage === 3 ? 3 : 5 }).map((_, i, arr) => (
          <Leaf key={`in${i}`} x={50} y={80} a={-140 + (100 / (arr.length - 1)) * i} l={L * 0.55} fill={c.sage} w={0.45} />
        ))}
        {stage === 3 && <Circle cx={50} cy={stalkTop - 2} r={3.2} fill={c.accentPink} />}
        {stage === 4 && (
          <G>
            {Array.from({ length: 5 }).map((_, i) => (
              <Ellipse key={i} cx={50} cy={stalkTop - 6} rx={3} ry={5} fill={c.accentPink} transform={`rotate(${i * 72} 50 ${stalkTop - 1})`} />
            ))}
            <Circle cx={50} cy={stalkTop - 1} r={2.4} fill={c.accentYellow} />
          </G>
        )}
      </G>
    );
  } else if (stage >= 2 && species === "bonsai") {
    const pads = stage === 2
      ? [[52, 58, 12, 6], [42, 66, 8, 4]]
      : stage === 3
        ? [[50, 38, 13, 6.5], [63, 52, 11, 5.5], [39, 56, 10, 5]]
        : [[50, 36, 16, 8], [65, 50, 13, 6.5], [36, 54, 12, 6], [58, 64, 9, 4.5]];
    body = (
      <G>
        <Path
          d={stage === 2 ? "M50 83 C 46 74, 57 70, 52 60" : "M50 83 C 44 72, 60 66, 52 54 C 47 47, 55 42, 50 38"}
          stroke={c.soil} strokeWidth={stage === 4 ? 6 : 5} fill="none" strokeLinecap="round"
        />
        {pads.slice(1).map(([x, y], i) => (
          <Line key={`b${i}`} x1={51} y1={y + 6} x2={x} y2={y} stroke={c.soil} strokeWidth={2.5} strokeLinecap="round" />
        ))}
        {pads.map(([x, y, rx, ry], i) => (
          <G key={i}>
            <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={leafDark} />
            <Ellipse cx={x - 2} cy={y - 2} rx={rx * 0.7} ry={ry * 0.6} fill={leaf} />
          </G>
        ))}
        {stage === 4 && [[44, 33], [56, 35], [62, 48], [33, 52], [70, 52]].map(([x, y], i) => (
          <Circle key={`f${i}`} cx={x} cy={y} r={2} fill={c.accentPink} />
        ))}
      </G>
    );
  }

  return (
    <Svg testID={testID} width={size} height={size * 1.2} viewBox="0 0 100 120" accessibilityRole="image">
      <G transform={drooping && stage > 0 ? "rotate(12 50 84)" : undefined}>{body}</G>
      <Path d="M29 89 L71 89 L66 116 L34 116 Z" fill={c.potClay} />
      <Rect x={25} y={82} width={50} height={9} rx={3} fill={c.potClay} />
      <Rect x={25} y={88} width={50} height={3} fill={c.soil} opacity={0.18} />
      <Ellipse cx={50} cy={83} rx={23} ry={2.5} fill={c.soil} />
      {stage === 0 && <Ellipse cx={50} cy={81} rx={4} ry={2.6} fill={c.soil} stroke={c.accentYellow} strokeWidth={0.8} />}
    </Svg>
  );
}
