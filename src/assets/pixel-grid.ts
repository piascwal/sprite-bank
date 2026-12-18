/* Vrai pixel art pour les planches du look 8 bits, d'après Depix (dépôt pix-pixelart, src/vendor/depix/).
   L'IA dessine du « faux » pixel art : de gros pixels à peu près réguliers, mais aux bords flous, avec des
   milliers de nuances et une transparence en dégradé. Agrandi sur un grand écran, ça bave.

   Ici, chaque case de la planche (une image de l'animation) est ramenée à une grille fixe : un pixel du
   dessin = un bloc de BLOCK × BLOCK pixels de la planche, d'une seule couleur, opaque ou transparent.
   La case de 256 px fait donc 64 pixels de dessin, et le personnage debout 40 : c'est la taille que l'IA
   dessine d'elle-même en 8 bits (mesurée sur toute la banque : un « gros pixel » de 4,6 à 5 px quand le
   personnage fait 192 px), si bien que le dessin n'est presque pas rééchantillonné, donc pas déformé
   (gabarit 8 bits : animations/norme.json, champ pixel8).

   Ce qui change par rapport à Depix, pensé pour une image seule :
   - la grille est cherchée case par case : sur une planche, chaque ligne a pu être mise à une échelle
     différente, la taille du pixel n'est donc pas la même partout ;
   - la palette est commune à toute la planche : une couleur ne change pas d'une image à l'autre
     (sinon le personnage « scintille » pendant l'animation) ;
   - le résultat est recalé sur la grille fixe de la planche, pour qu'un agrandissement entier (×2, ×4…)
     reste net partout, et que toutes les planches d'un personnage aient la même taille de pixel.
   Sans DOM : testable tel quel, et utilisé aussi par le script de retraitement de la banque. */
import { detectBackground } from '../vendor/depix/background.js';
import { cleanup } from '../vendor/depix/cleanup.js';
import { detectGrid, gridLines } from '../vendor/depix/gridDetect.js';
import { applyPalette, colorHistogram, medianCut } from '../vendor/depix/palette.js';
import { sampleCells } from '../vendor/depix/sampleCells.js';
import { ANIM_NORM, PIXEL8_PIXEL } from './sheet-norm';

/** Image RVBA sans DOM (compatible ImageData). */
export interface Rgba {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Taille, en pixels de la planche, d'un pixel du dessin 8 bits (divise la case, la taille debout et le sol). */
export const PIXEL8_BLOCK = PIXEL8_PIXEL;
/** Couleurs de toute une planche 8 bits (le personnage, son contour, ses ombres et les symboles). */
export const PIXEL8_COLORS = 32;
/** En dessous de cette confiance, la grille détectée n'est pas crue : la case est lue sur la grille fixe. */
const MIN_CONFIDENCE = 0.2;

const blank = (width: number, height: number): Rgba => ({
  width,
  height,
  data: new Uint8ClampedArray(width * height * 4),
});

/** Une case de la planche, copiée à part. */
function crop(img: Rgba, x0: number, y0: number, w: number, h: number): Rgba {
  const out = blank(w, h);
  for (let y = 0; y < h; y++) {
    const from = ((y0 + y) * img.width + x0) * 4;
    out.data.set(img.data.subarray(from, from + w * 4), y * w * 4);
  }
  return out;
}

/** Index de l'intervalle [lines[i], lines[i+1]) qui contient v, ou -1. */
function cellIndex(lines: number[], v: number): number {
  let lo = 0;
  let hi = lines.length - 2;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (v < lines[mid]!) hi = mid - 1;
    else if (v >= lines[mid + 1]!) lo = mid + 1;
    else return mid;
  }
  return -1;
}

/**
 * Une case de la planche en pixels de dessin : (w / block) × (h / block), chaque pixel d'une seule couleur
 * (médiane de l'intérieur de son « gros pixel » d'origine), opaque ou transparent.
 */
export function cellToPixels(cell: Rgba, block: number, detect = true, zoom = 1, ground = cell.height): Rgba {
  const cols = Math.floor(cell.width / block);
  const rows = Math.floor(cell.height / block);
  const out = blank(cols, rows);
  let opaque = 0;
  for (let i = 3; i < cell.data.length; i += 4) if (cell.data[i]! >= 128) opaque++;
  if (!opaque) return out;
  const found = detect ? detectGrid(cell) : { period: block, offsetX: 0, offsetY: 0, confidence: 0 };
  // une grille plus fine que la grille fixe perdrait des détails : la grille fixe est lue directement
  const grid =
    found.confidence >= MIN_CONFIDENCE && found.period >= (block / zoom) * 0.75
      ? found
      : { period: block, offsetX: 0, offsetY: 0 };
  const lines = gridLines(grid, cell.width, cell.height);
  const big = sampleCells(cell, lines, detectBackground(cell));
  // chaque pixel de dessin prend la couleur du « gros pixel » d'origine qui contient son centre, après mise
  // à l'échelle `zoom` autour du milieu de la case, au niveau du sol (les pieds ne bougent pas)
  const cx = cell.width / 2;
  for (let y = 0; y < rows; y++) {
    const j = cellIndex(lines.ys, ground + (y * block + block / 2 - ground) / zoom);
    if (j < 0) continue;
    for (let x = 0; x < cols; x++) {
      const i = cellIndex(lines.xs, cx + (x * block + block / 2 - cx) / zoom);
      if (i < 0) continue;
      const from = (j * big.width + i) * 4;
      out.data.set(big.data.subarray(from, from + 4), (y * cols + x) * 4);
    }
  }
  return out;
}

/** Agrandit une image au plus proche voisin, d'un facteur entier : aucune couleur nouvelle, bords nets. */
export function upscale(img: Rgba, k: number): Rgba {
  const out = blank(img.width * k, img.height * k);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const from = (Math.floor(y / k) * img.width + Math.floor(x / k)) * 4;
      out.data.set(img.data.subarray(from, from + 4), (y * out.width + x) * 4);
    }
  }
  return out;
}

export interface PixelizeOptions {
  frameWidth: number;
  frameHeight: number;
  block?: number;
  colors?: number;
  /** Chercher la grille de chaque case (sinon : lecture directe sur la grille fixe). */
  detect?: boolean;
  /** Mise à l'échelle du dessin autour des pieds (1 : taille gardée). */
  zoom?: number;
  /** Ligne de sol, depuis le haut de la case. */
  ground?: number;
}

/**
 * Planche rangée (cases de frameWidth × frameHeight) → la même planche en vrai pixel art, même taille :
 * grille fixe de `block` px, palette commune de `colors` couleurs, alpha franc, poussières retirées.
 * Renvoie aussi la planche en pixels de dessin (1 pixel = 1 pixel du dessin), `small`.
 */
export function pixelizeSheet(sheet: Rgba, options: PixelizeOptions): { image: Rgba; small: Rgba } {
  const { frameWidth, frameHeight, block = PIXEL8_BLOCK, colors = PIXEL8_COLORS } = options;
  const { detect = true, zoom = 1, ground = ANIM_NORM.ground } = options;
  const cw = frameWidth / block;
  const ch = frameHeight / block;
  const cols = Math.floor(sheet.width / frameWidth);
  const rows = Math.floor(sheet.height / frameHeight);
  let small = blank(cols * cw, rows * ch);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pixels = cellToPixels(
        crop(sheet, c * frameWidth, r * frameHeight, frameWidth, frameHeight),
        block,
        detect,
        zoom,
        ground,
      );
      for (let y = 0; y < ch; y++) {
        const from = y * cw * 4;
        small.data.set(pixels.data.subarray(from, from + cw * 4), ((r * ch + y) * small.width + c * cw) * 4);
      }
    }
  }
  // une seule palette pour toute la planche, puis les pixels seuls et les petits trous
  small = applyPalette(small, medianCut(colorHistogram(small), colors));
  small = cleanup(small, { isolated: true, minIsland: 3, fillHoles: true });
  return { image: upscale(small, block), small };
}

/** Écart relatif toléré entre les tailles de « gros pixel » des cases d'une planche régulière. */
const REGULAR_SPREAD = 0.06;

/**
 * La planche est-elle vraiment dessinée en gros pixels réguliers ? Taille du « gros pixel » de chaque case
 * (grille trouvée avec assez de confiance), et verdict : presque toutes les cases ont une grille, toutes de
 * la même taille. Sinon (dessin détaillé, pixels de tailles mélangées), la conversion déformerait le dessin :
 * mieux vaut régénérer la planche.
 */
export function sheetGrid(
  sheet: Rgba,
  frameWidth: number,
  frameHeight: number,
): { periods: number[]; regular: boolean } {
  const periods: number[] = [];
  let drawn = 0;
  for (let r = 0; r < Math.floor(sheet.height / frameHeight); r++) {
    for (let c = 0; c < Math.floor(sheet.width / frameWidth); c++) {
      const cell = crop(sheet, c * frameWidth, r * frameHeight, frameWidth, frameHeight);
      if (pixelStats(cell).colors === 0) continue;
      drawn++;
      const grid = detectGrid(cell);
      if (grid.confidence >= MIN_CONFIDENCE) periods.push(grid.period);
    }
  }
  const sorted = [...periods].sort((a, b) => a - b);
  const median = sorted[sorted.length >> 1] ?? 0;
  const regular =
    drawn > 0 &&
    periods.length >= drawn * 0.8 &&
    sorted.every((p) => Math.abs(p / median - 1) <= REGULAR_SPREAD);
  return { periods, regular };
}

/** Mesures d'une image : combien de couleurs, combien de pixels semi-transparents. */
export function pixelStats(img: Rgba): { colors: number; semi: number } {
  const seen = new Set<number>();
  let semi = 0;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]!;
    if (a > 0 && a < 255) semi++;
    if (a > 0) seen.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!);
  }
  return { colors: seen.size, semi };
}
