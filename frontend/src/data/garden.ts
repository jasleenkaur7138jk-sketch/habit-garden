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

export type DecorKind = "stone" | "bench" | "lantern";
export interface Decor { id: string; kind: DecorKind; pos: Pos }

// Every 2 earned badges unlocks the next decoration. Stepping stones can repeat to build a path.
export const DECOR_INFO: Record<DecorKind, { label: string; badges: number; max: number; w: number; h: number }> = {
  stone: { label: "Stepping stones", badges: 2, max: 6, w: 44, h: 26 },
  bench: { label: "Garden bench", badges: 4, max: 1, w: 92, h: 56 },
  lantern: { label: "Lantern", badges: 6, max: 1, w: 34, h: 70 },
};
export const DECOR_ORDER: DecorKind[] = ["stone", "bench", "lantern"];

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
  } else {
    b = `<ellipse cx="17" cy="67" rx="12" ry="3" fill="${c.leafDark}" opacity="0.35"/>` +
      `<circle cx="17" cy="21" r="16" fill="${c.accentYellow}" opacity="0.28"/>` +
      `<rect x="15" y="30" width="4" height="37" rx="1.5" fill="${c.soil}"/>` +
      `<path d="M6 13 L17 4 L28 13 Z" fill="${c.soil}"/>` +
      `<rect x="9" y="13" width="16" height="18" rx="2" fill="${c.accentYellow}" stroke="${c.soil}" stroke-width="2"/>` +
      `<rect x="15.5" y="13" width="3" height="18" fill="${c.soil}" opacity="0.45"/>`;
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
