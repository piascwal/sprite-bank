/* Découpe d'une planche en grille (quartiers isométriques) : l'IA place chaque version à peu près au
   centre de sa case, sans grille exacte. On part des coupes régulières et on décale chacune vers la bande
   la plus vide de fond magenta autour d'elle, pour ne jamais trancher un sujet qui déborde un peu.
   Sans DOM : testable tel quel. */
import type { Rect } from './sheet-slicer';

/** Part de la case dans laquelle une coupe peut se déplacer, de chaque côté de sa place régulière. */
const SEARCH = 0.25;

/** Le pixel est-il du fond magenta (ou déjà transparent) ? */
export function isBackground(r: number, g: number, b: number, a: number): boolean {
  if (a < 24) return true;
  const max = Math.max(r, b);
  return max > 60 && Math.abs(r - b) / max < 0.3 && (Math.min(r, b) - g) / max > 0.3;
}

/** Les bornes de `parts` morceaux sur un profil (nombre de pixels du sujet par colonne ou par ligne). */
export function findCuts(profile: readonly number[], parts: number): number[] {
  const len = profile.length;
  const cuts = [0];
  for (let k = 1; k < parts; k++) {
    const ideal = (k * len) / parts;
    const reach = (SEARCH * len) / parts;
    let best = Math.round(ideal);
    for (let i = Math.ceil(ideal - reach); i <= Math.floor(ideal + reach); i++) {
      const value = profile[i] ?? Infinity;
      const current = profile[best] ?? Infinity;
      if (value < current || (value === current && Math.abs(i - ideal) < Math.abs(best - ideal))) best = i;
    }
    cuts.push(best);
  }
  cuts.push(len);
  return cuts;
}

/** Nombre de pixels du sujet par ligne (sur toute la largeur) ou par colonne (dans une bande de lignes). */
function profile(data: Uint8ClampedArray, w: number, area: Rect, byRow: boolean): number[] {
  const out = new Array<number>(byRow ? area.y1 - area.y0 : area.x1 - area.x0).fill(0);
  for (let y = area.y0; y < area.y1; y++)
    for (let x = area.x0; x < area.x1; x++) {
      const i = (y * w + x) * 4;
      if (isBackground(data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!)) continue;
      out[byRow ? y - area.y0 : x - area.x0]! += 1;
    }
  return out;
}

/** Les cases d'une planche RGBA de `cols` × `rows`, de gauche à droite puis de haut en bas. */
export function gridCells(data: Uint8ClampedArray, w: number, h: number, cols: number, rows: number): Rect[] {
  const whole = { x0: 0, y0: 0, x1: w, y1: h };
  const ys = findCuts(profile(data, w, whole, true), rows);
  const cells: Rect[] = [];
  for (let r = 0; r < rows; r++) {
    const band = { x0: 0, y0: ys[r]!, x1: w, y1: ys[r + 1]! };
    const xs = findCuts(profile(data, w, band, false), cols);
    for (let c = 0; c < cols; c++) cells.push({ x0: xs[c]!, y0: band.y0, x1: xs[c + 1]!, y1: band.y1 });
  }
  return cells;
}
