// SVG string version of the plant for the Android home-screen widget (SvgWidget needs a string).
import type { Species } from "@/src/data/model";
import type { ThemeColors } from "@/src/theme";

const leaf = (x: number, y: number, a: number, l: number, fill: string, w = 0.35) =>
  `<path d="M0 0 Q${l / 2} ${-l * w} ${l} 0 Q${l / 2} ${l * w} 0 0" fill="${fill}" transform="translate(${x} ${y}) rotate(${a})"/>`;

export function plantSvg(species: Species, stage: number, drooping: boolean, c: ThemeColors, sparkle = false): string {
  const lf = drooping ? c.sage : c.leaf;
  const ld = drooping ? c.muted : c.leafDark;
  const st = drooping ? c.sage : c.stem;
  let body = "";
  if (stage === 1) {
    body = `<line x1="50" y1="83" x2="50" y2="68" stroke="${st}" stroke-width="2.5" stroke-linecap="round"/>${leaf(50, 70, -150, 12, lf, 0.45)}${leaf(50, 70, -30, 12, ld, 0.45)}`;
  } else if (stage >= 2 && species === "succulent") {
    const n = stage === 2 ? 5 : stage === 3 ? 7 : 9;
    const L = stage === 2 ? 15 : stage === 3 ? 19 : 23;
    if (stage >= 3) body += `<line x1="50" y1="80" x2="50" y2="${stage === 3 ? 54 : 46}" stroke="${st}" stroke-width="2"/>`;
    for (let i = 0; i < n; i++) body += leaf(50, 81, -165 + (150 / (n - 1)) * i, L, i % 2 ? lf : ld, 0.42);
    if (stage === 3) body += `<circle cx="50" cy="52" r="3.2" fill="${c.accentPink}"/>`;
    if (stage === 4) {
      for (let i = 0; i < 5; i++) body += `<ellipse cx="50" cy="39" rx="3" ry="5" fill="${c.accentPink}" transform="rotate(${i * 72} 50 45)"/>`;
      body += `<circle cx="50" cy="45" r="2.4" fill="${c.accentYellow}"/>`;
    }
  } else if (stage >= 2 && species === "bonsai") {
    const pads = stage === 2 ? [[52, 58, 12, 6], [42, 66, 8, 4]] : stage === 3 ? [[50, 38, 13, 6.5], [63, 52, 11, 5.5], [39, 56, 10, 5]] : [[50, 36, 16, 8], [65, 50, 13, 6.5], [36, 54, 12, 6], [58, 64, 9, 4.5]];
    body += `<path d="${stage === 2 ? "M50 83 C 46 74, 57 70, 52 60" : "M50 83 C 44 72, 60 66, 52 54 C 47 47, 55 42, 50 38"}" stroke="${c.soil}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    for (const [x, y, rx, ry] of pads) body += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${ld}"/><ellipse cx="${x - 2}" cy="${y - 2}" rx="${rx * 0.7}" ry="${ry * 0.6}" fill="${lf}"/>`;
    if (stage === 4) for (const [x, y] of [[44, 33], [56, 35], [62, 48], [33, 52], [70, 52]]) body += `<circle cx="${x}" cy="${y}" r="2" fill="${c.accentPink}"/>`;
  } else if (stage >= 2 && species === "lavender") {
    const s = stage === 2 ? 60 : stage === 3 ? 44 : 36;
    for (const [x, y] of [[38, s + 5], [50, s], [62, s + 5]]) {
      body += `<path d="M50 83 Q${(50 + x) / 2} ${(83 + y) / 2 + 6} ${x} ${y}" stroke="${st}" stroke-width="2" fill="none"/>`;
      if (stage >= 3) for (let j = 0; j < (stage === 4 ? 6 : 3); j++) body += `<ellipse cx="${x}" cy="${y + j * 3.2}" rx="${stage === 4 ? 2.6 : 1.8}" ry="${stage === 4 ? 3.4 : 2.2}" fill="${c.accentLavender}"/>`;
    }
    body += leaf(50, 80, -140, 15, lf, 0.15) + leaf(50, 80, -40, 15, ld, 0.15);
  } else if (stage >= 2) {
    const top = stage === 2 ? 50 : 34;
    body += `<line x1="50" y1="83" x2="50" y2="${top}" stroke="${st}" stroke-width="3" stroke-linecap="round"/>${leaf(50, 72, -160, 17, lf, 0.4)}${leaf(50, 63, -20, 17, ld, 0.4)}`;
    if (stage === 3) body += `<circle cx="50" cy="${top - 3}" r="6" fill="${ld}"/>`;
    if (stage === 4) {
      for (let i = 0; i < 12; i++) body += `<ellipse cx="50" cy="${top - 13}" rx="3.6" ry="8" fill="${c.accentYellow}" transform="rotate(${i * 30} 50 ${top - 3})"/>`;
      body += `<circle cx="50" cy="${top - 3}" r="7" fill="${c.soil}"/>`;
    }
  }
  const tilt = drooping && stage > 0 ? ` transform="rotate(12 50 84)"` : "";
  const seed = stage === 0 ? `<ellipse cx="50" cy="81" rx="4" ry="2.6" fill="${c.soil}" stroke="${c.accentYellow}" stroke-width="0.8"/>` : "";
  // "All tended" sparkle: a soft glow behind the plant plus four-point stars around it.
  const star = (x: number, y: number, r: number, fill: string) =>
    `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="${fill}"/>`;
  const glow = sparkle ? `<circle cx="50" cy="56" r="40" fill="${c.accentYellow}" opacity="0.18"/><circle cx="50" cy="56" r="28" fill="${c.accentYellow}" opacity="0.14"/>` : "";
  const stars = sparkle
    ? star(16, 22, 7, c.accentYellow) + star(84, 16, 6, c.accentYellow) + star(88, 58, 4.5, c.accentPink) + star(12, 64, 4, c.accentLavender) + star(70, 30, 3, c.accentPink) + star(28, 40, 2.6, c.accentYellow)
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="100" height="120">${glow}<g${tilt}>${body}</g>` +
    `<path d="M29 89 L71 89 L66 116 L34 116 Z" fill="${c.potClay}"/><rect x="25" y="82" width="50" height="9" rx="3" fill="${c.potClay}"/>` +
    `<ellipse cx="50" cy="83" rx="23" ry="2.5" fill="${c.soil}"/>${seed}${stars}</svg>`;
}
