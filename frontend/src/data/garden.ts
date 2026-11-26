// Pure garden-scene geometry and decorations, shared by the app's Garden tab and the home-screen widget.
import type { ThemeColors } from "@/src/theme";

export const POT_W = 104;
export const POT_H = 176;
export const SKY = 96;
export const ROW_H = 190;
export const GROUND_TOP = SKY - 40;

// Positions are [x as a fraction of the free width, y in px from the top of the grass].
export type Pos = [number, number];
export type Layout = Record<string, Pos>;

export type DecorKind = "stone" | "bench" | "lantern" | "birdbath" | "fence" | "flowerbed";
export interface Decor { id: string; kind: DecorKind; pos: Pos }

// Every 2 earned badges unlocks the next decoration. Stepping stones can repeat to build a path.
export const DECOR_INFO: Record<DecorKind, { label: string; badges: number; max: number; w: number; h: number }> = {
  stone: { label: "Stepping stones", badges: 2, max: 6, w: 44, h: 26 },
  bench: { label: "Garden bench", badges: 4, max: 1, w: 92, h: 56 },
  lantern: { label: "Lantern", badges: 6, max: 1, w: 34, h: 70 },
  birdbath: { label: "Birdbath", badges: 8, max: 1, w: 50, h: 60 },
  fence: { label: "Fence pieces", badges: 10, max: 6, w: 60, h: 40 },
  flowerbed: { label: "Flower beds", badges: 12, max: 4, w: 70, h: 34 },
};
export const DECOR_ORDER: DecorKind[] = ["stone", "bench", "lantern", "birdbath", "fence", "flowerbed"];

export const isUnlocked = (kind: DecorKind, earned: number) => earned >= DECOR_INFO[kind].badges;

// Three pots per row with the middle one stepped down a little, so rows feel planted rather than gridded.
export function defaultPos(i: number): Pos {
  const col = i % 3;
  return [[0, 0.5, 1][col], Math.floor(i / 3) * ROW_H + (col === 1 ? 28 : 0)];
}

export function decorSvg(kind: DecorKind, c: ThemeColors): string {
  const { w, h } = DECOR_INFO[kind];
  let b = "";
  if (kind === "stone") {
    b = `<ellipse cx="22" cy="17" rx="20" ry="8" fill="${c.leafDark}" opacity="0.35"/>` +
      `<ellipse cx="22" cy="13" rx="19" ry="9" fill="${c.borderStrong}" stroke="${c.muted}" stroke-width="1.2"/>` +
      `<ellipse cx="17" cy="10" rx="8" ry="3" fill="${c.surfaceTertiary}" opacity="0.7"/>`;
  } else if (kind === "bench") {
    b = `<ellipse cx="46" cy="52" rx="42" ry="4" fill="${c.leafDark}" opacity="0.35"/>` +
      `<rect x="12" y="6" width="5" height="40" rx="2" fill="${c.soil}"/><rect x="75" y="6" width="5" height="40" rx="2" fill="${c.soil}"/>` +
      `<rect x="8" y="6" width="76" height="7" rx="3" fill="${c.potClay}"/><rect x="8" y="17" width="76" height="7" rx="3" fill="${c.potClay}"/>` +
      `<rect x="4" y="30" width="84" height="8" rx="3" fill="${c.soil}"/>` +
      `<rect x="10" y="36" width="5" height="16" rx="2" fill="${c.soil}"/><rect x="77" y="36" width="5" height="16" rx="2" fill="${c.soil}"/>`;
  } else if (kind === "lantern") {
    b = `<ellipse cx="17" cy="67" rx="12" ry="3" fill="${c.leafDark}" opacity="0.35"/>` +
      `<circle cx="17" cy="21" r="16" fill="${c.accentYellow}" opacity="0.28"/>` +
      `<rect x="15" y="30" width="4" height="37" rx="1.5" fill="${c.soil}"/>` +
      `<path d="M6 13 L17 4 L28 13 Z" fill="${c.soil}"/>` +
      `<rect x="9" y="13" width="16" height="18" rx="2" fill="${c.accentYellow}" stroke="${c.soil}" stroke-width="2"/>` +
      `<rect x="15.5" y="13" width="3" height="18" fill="${c.soil}" opacity="0.45"/>`;
  } else if (kind === "birdbath") {
    b = `<ellipse cx="25" cy="57" rx="16" ry="3" fill="${c.leafDark}" opacity="0.35"/>` +
      `<path d="M20 55 L22 30 L28 30 L30 55 Z" fill="${c.borderStrong}" stroke="${c.muted}" stroke-width="1"/>` +
      `<rect x="14" y="52" width="22" height="5" rx="2" fill="${c.borderStrong}" stroke="${c.muted}" stroke-width="1"/>` +
      `<path d="M4 22 Q25 42 46 22 Z" fill="${c.borderStrong}" stroke="${c.muted}" stroke-width="1.2"/>` +
      `<ellipse cx="25" cy="22" rx="21" ry="4.5" fill="${c.brandTertiary}" stroke="${c.muted}" stroke-width="1"/>` +
      `<ellipse cx="35" cy="15" rx="5.5" ry="4" fill="${c.potClay}"/><circle cx="39.5" cy="11.5" r="2.8" fill="${c.potClay}"/>` +
      `<path d="M42 11 L45.5 12 L42 13 Z" fill="${c.accentYellow}"/><circle cx="40" cy="11" r="0.8" fill="${c.soil}"/>`;
  } else if (kind === "fence") {
    b = `<ellipse cx="30" cy="38" rx="29" ry="2.5" fill="${c.leafDark}" opacity="0.3"/>`;
    for (const x of [3, 24, 45]) b += `<path d="M${x} 38 L${x} 9 L${x + 6} 2 L${x + 12} 9 L${x + 12} 38 Z" fill="${c.potClay}" stroke="${c.soil}" stroke-width="1"/>`;
    b += `<rect x="0" y="14" width="60" height="5" rx="1.5" fill="${c.soil}"/><rect x="0" y="27" width="60" height="5" rx="1.5" fill="${c.soil}"/>`;
  } else {
    b = `<ellipse cx="35" cy="30" rx="34" ry="4" fill="${c.leafDark}" opacity="0.3"/>` +
      `<rect x="2" y="15" width="66" height="15" rx="6" fill="${c.soil}"/>` +
      `<ellipse cx="35" cy="16" rx="31" ry="5.5" fill="${c.leafDark}"/>`;
    const fl = [[10, 12, c.accentPink], [20, 8, c.accentYellow], [30, 12, c.accentLavender], [40, 7, c.accentPink], [50, 12, c.accentYellow], [60, 9, c.accentLavender]] as const;
    for (const [x, y, col] of fl) {
      b += `<ellipse cx="${x - 3}" cy="${y + 4}" rx="3.5" ry="1.6" fill="${c.leaf}" transform="rotate(-25 ${x - 3} ${y + 4})"/>`;
      b += `<circle cx="${x}" cy="${y}" r="3.6" fill="${col}"/><circle cx="${x}" cy="${y}" r="1.2" fill="${c.surface}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${b}</svg>`;
}

const validPos = (v: unknown): v is Pos =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Number.isFinite(n));
const clampPos = (p: Pos): Pos => [Math.min(Math.max(p[0], 0), 1), Math.min(Math.max(Math.round(p[1]), 0), 5000)];

// Used when restoring a backup so a damaged file can't break the garden.
export function cleanLayout(v: unknown): Layout {
  const out: Layout = {};
  if (v && typeof v === "object" && !Array.isArray(v)) {
    for (const [id, p] of Object.entries(v)) if (validPos(p)) out[id] = clampPos(p);
  }
  return out;
}

export function cleanDecor(v: unknown): Decor[] {
  if (!Array.isArray(v)) return [];
  const out: Decor[] = [];
  for (const d of v) {
    if (!d || typeof d.id !== "string" || !(d.kind in DECOR_INFO) || !validPos(d.pos)) continue;
    if (out.filter((x) => x.kind === d.kind).length >= DECOR_INFO[d.kind as DecorKind].max) continue;
    out.push({ id: d.id, kind: d.kind, pos: clampPos(d.pos) });
  }
  return out;
}
