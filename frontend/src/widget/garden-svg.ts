// Whole-garden picture for the home-screen widget, built as one SVG string from the user's own arrangement.
import { DECOR_INFO, decorSvg, Pos } from "@/src/data/garden";
import type { Species } from "@/src/data/model";
import type { ThemeColors } from "@/src/theme";

import { plantSvg } from "./plant-svg";

export interface WidgetGarden {
  pots: { species: Species; stage: number; drooping: boolean; pos: Pos }[];
  decor: { kind: keyof typeof DECOR_INFO; pos: Pos }[];
}

const inner = (svg: string) => svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
const APP_PLANT_SCALE = 0.76; // the app draws a 100-wide plant at 76px

export function gardenSvg(g: WidgetGarden, c: ThemeColors, W: number, H: number, sparkle: boolean): string {
  const sky = Math.round(H * 0.3);
  let s = `<rect width="${W}" height="${H}" fill="${c.brandTertiary}"/>`;
  s += `<circle cx="${W - 26}" cy="${Math.round(sky * 0.45)}" r="${Math.round(sky * 0.28)}" fill="${c.accentYellow}" opacity="0.55"/>`;
  s += `<path d="M0 ${sky + 6} Q ${W * 0.25} ${sky - 16} ${W * 0.55} ${sky + 2} T ${W} ${sky - 4} L ${W} ${H} L 0 ${H} Z" fill="${c.sage}"/>`;
  s += `<path d="M0 ${sky + 18} Q ${W * 0.35} ${sky + 4} ${W * 0.7} ${sky + 16} T ${W} ${sky + 14} L ${W} ${H} L 0 ${H} Z" fill="${c.leaf}" opacity="0.55"/>`;
  for (let i = 0; i < 18; i++) {
    const x = (((i * 37) % 100) / 100) * W;
    const y = sky + 20 + (((i * 53) % 100) / 100) * (H - sky - 24);
    s += `<path d="M${x} ${y} l-2 -6 M${x} ${y} l0 -7 M${x} ${y} l2 -6" stroke="${c.leafDark}" stroke-width="1" stroke-linecap="round" opacity="0.55"/>`;
  }
  const potH = Math.min(H * 0.48, 76);
  const sc = potH / 120;
  const ground0 = sky - potH * 0.3;
  const rows = Math.max(1, Math.ceil(g.pots.length / 3));
  // Scale against the app's full row height so small offsets (like the stepped middle pot) stay small.
  const maxY = Math.max(rows * 190, ...g.pots.map((p) => p.pos[1]), ...g.decor.map((d) => d.pos[1]));
  const items = [
    ...g.decor.map((d) => {
      const k = sc / APP_PLANT_SCALE;
      return { pos: d.pos, w: DECOR_INFO[d.kind].w * k, h: DECOR_INFO[d.kind].h * k, k, svg: inner(decorSvg(d.kind, c)) };
    }),
    ...g.pots.map((p) => ({ pos: p.pos, w: 100 * sc, h: potH, k: sc, svg: inner(plantSvg(p.species, p.stage, p.drooping && !sparkle, c, sparkle)) })),
  ].sort((a, b) => a.pos[1] - b.pos[1]);
  for (const it of items) {
    const x = it.pos[0] * Math.max(0, W - it.w);
    const y = ground0 + (it.pos[1] / maxY) * Math.max(0, H - it.h - ground0);
    s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${it.k.toFixed(3)})">${it.svg}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<defs><clipPath id="r"><rect width="${W}" height="${H}" rx="14"/></clipPath></defs><g clip-path="url(#r)">${s}</g></svg>`;
}
