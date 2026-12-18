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
import { detectBackground, isBackgroundPixel } from '../vendor/depix/background.js';
import { cleanup } from '../vendor/depix/cleanup.js';
import { detectGrid, gridLines } from '../vendor/depix/gridDetect.js';
import { applyPalette, colorHistogram, medianCut } from '../vendor/depix/palette.js';
import { sampleCells } from '../vendor/depix/sampleCells.js';
import { ANIM_NORM, PIXEL8_PIXEL } from './sheet-norm';

/** Retire les pixels seuls et les petits îlots, bouche les petits trous (réglable à l'import : `clean`). */
const tidy = <T extends Rgba>(img: T, clean = true): T =>
  clean ? (cleanup(img, { isolated: true, minIsland: 3, fillHoles: true }) as T) : img;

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
/** Fond des images de la banque : la transparence. */
const TRANSPARENT_BACKGROUND = { r: 0, g: 0, b: 0, transparent: true };

/** Un magenta de fond d'IA (jamais exactement #FF00FF) : rouge et bleu forts et proches, vert faible. */
const isMagenta = ({ r, g, b }: { r: number; g: number; b: number }): boolean =>
  r > 120 && b > 120 && g < 0.6 * Math.min(r, b) && Math.abs(r - b) < 0.35 * Math.max(r, b);

/**
 * Fond d'une image : la transparence (images déjà détourées), ou le magenta de l'IA s'il borde encore l'image,
 * pour qu'il ne compte jamais dans la palette. Une texture opaque (herbe…) n'a pas de fond : sa couleur de
 * bord n'en est pas un.
 */
function backgroundOf(img: Rgba): { r: number; g: number; b: number; transparent: boolean } {
  const found = detectBackground(img);
  return !found.transparent && isMagenta(found) ? found : TRANSPARENT_BACKGROUND;
}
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
  if (block === 1 && zoom === 1) return alphaOnly(cell);
  const found = detect ? detectGrid(cell) : { period: block, offsetX: 0, offsetY: 0, confidence: 0 };
  const expected = block / zoom;
  // une grille plus fine que la grille fixe perdrait des détails : la grille fixe est lue directement
  const grid =
    found.confidence >= MIN_CONFIDENCE && found.period >= expected * 0.75
      ? { ...found, period: harmonicFix(found.period, expected) }
      : { period: block, offsetX: 0, offsetY: 0 };
  const lines = gridLines(grid, cell.width, cell.height);
  const big = sampleCells(cell, lines, backgroundOf(cell));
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

/**
 * La détection peut trouver un multiple de la vraie taille de « gros pixel » (2 ou 3 fois) quand les couleurs
 * changent par paquets (main levée devant la tête, bras le long du corps) : le dessin deviendrait des pâtés.
 * Une période bien plus grande que celle attendue est ramenée à la fraction entière la plus proche ; les lignes
 * de la grille trouvée restent des lignes de la grille corrigée (même décalage).
 */
export function harmonicFix(period: number, expected: number): number {
  if (period < expected * HARMONIC_LIMIT) return period;
  return period / Math.max(1, Math.round(period / expected));
}

/** Au-delà de 1,5 fois la taille attendue, la période détectée est un multiple de la vraie. */
const HARMONIC_LIMIT = 1.5;

/** Grille de 1 px : chaque pixel garde sa couleur, opaque ou transparent (le fond magenta est retiré). */
function alphaOnly(img: Rgba): Rgba {
  const out = blank(img.width, img.height);
  const bg = backgroundOf(img);
  for (let i = 0; i < img.data.length; i += 4) {
    if (isBackgroundPixel(img.data, i, bg)) continue;
    out.data.set(img.data.subarray(i, i + 3), i);
    out.data[i + 3] = 255;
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
  /** Retirer les poussières (pixels seuls) et boucher les petits trous. */
  clean?: boolean;
}

/**
 * Planche rangée (cases de frameWidth × frameHeight) → la même planche en vrai pixel art, même taille :
 * grille fixe de `block` px, palette commune de `colors` couleurs, alpha franc, poussières retirées.
 * Renvoie aussi la planche en pixels de dessin (1 pixel = 1 pixel du dessin), `small`.
 */
export function pixelizeSheet(sheet: Rgba, options: PixelizeOptions): { image: Rgba; small: Rgba } {
  const { frameWidth, frameHeight, block = PIXEL8_BLOCK, colors = PIXEL8_COLORS } = options;
  const { detect = true, zoom = 1, ground = ANIM_NORM.ground, clean = true } = options;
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
  small = tidy(small, clean);
  return { image: upscale(small, block), small };
}

/**
 * Une image seule (pose, élément de quartier, multimon…) → la même, même taille, en vrai pixel art : grille de
 * `block` px (fixe, ou celle du dessin si `detect` la trouve), palette de `colors` couleurs, alpha franc.
 */
export function pixelizeImage(
  img: Rgba,
  options: { block: number; colors: number; detect?: boolean; clean?: boolean },
): Rgba {
  const { block, colors, detect = false, clean = true } = options;
  let small = cellToPixels(img, block, detect);
  small = applyPalette(small, medianCut(colorHistogram(small), colors));
  small = tidy(small, clean);
  // même taille que l'original : la bande de moins d'un bloc à droite et en bas prolonge le dernier bloc
  // (une texture qui se répète reste pleine jusqu'au bord)
  const out = blank(img.width, img.height);
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) {
      const sx = Math.min(Math.floor(x / block), small.width - 1);
      const sy = Math.min(Math.floor(y / block), small.height - 1);
      const from = (sy * small.width + sx) * 4;
      out.data.set(small.data.subarray(from, from + 4), (y * img.width + x) * 4);
    }
  return out;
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

/** Écart entre une image et sa conversion : silhouette (part de pixels opaques qui changent) et couleur. */
export function conversionGap(before: Rgba, after: Rgba): { shape: number; color: number } {
  const a = before.data;
  const b = after.data;
  let opaque = 0;
  let changed = 0;
  let both = 0;
  let err = 0;
  for (let i = 0; i < a.length; i += 4) {
    const oa = a[i + 3]! >= 128;
    const ob = b[i + 3]! >= 128;
    if (oa) opaque++;
    if (oa !== ob) changed++;
    if (oa && ob) {
      both++;
      err +=
        (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!)) / 3;
    }
  }
  return { shape: opaque ? changed / opaque : 0, color: both ? err / both : 0 };
}

/** Écarts tolérés : au-delà, la conversion se verrait (détails fins perdus, couleurs ternies). */
export const MAX_GAP = { shape: 0.03, color: 7 };

/** Confiance et taille minimales d'une grille détectée pour s'en servir (en dessous : pas de vrais gros pixels). */
const RESTORE_MIN = { confidence: 0.5, period: 2.5 };

/**
 * Depix à l'identique, même taille : la grille du dessin est retrouvée, chaque case prend une seule couleur
 * (médiane de son intérieur) et la garde sur toute sa surface. Les cases restent exactement là où le dessin
 * les avait mises (aucun recalage), ce qui ne déplace aucun détail. Null si l'image n'a pas de vraie grille.
 */
export function restoreGrid(img: Rgba, colors: number, clean = true): Rgba | null {
  const grid = detectGrid(img);
  if (grid.confidence < RESTORE_MIN.confidence || grid.period < RESTORE_MIN.period) return null;
  const lines = gridLines(grid, img.width, img.height);
  let cells = sampleCells(img, lines, backgroundOf(img));
  cells = applyPalette(cells, medianCut(colorHistogram(cells), colors));
  cells = tidy(cells, clean);
  const out = blank(img.width, img.height);
  for (let y = 0; y < img.height; y++) {
    const j = Math.max(
      0,
      Math.min(
        cells.height - 1,
        cellIndex(lines.ys, y) < 0 ? (y < lines.ys[0]! ? 0 : cells.height - 1) : cellIndex(lines.ys, y),
      ),
    );
    for (let x = 0; x < img.width; x++) {
      const ci = cellIndex(lines.xs, x);
      const i = Math.max(
        0,
        Math.min(cells.width - 1, ci < 0 ? (x < lines.xs[0]! ? 0 : cells.width - 1) : ci),
      );
      const from = (j * cells.width + i) * 4;
      out.data.set(cells.data.subarray(from, from + 4), (y * img.width + x) * 4);
    }
  }
  return out;
}

/**
 * La conversion la plus légère qui ne se voit pas, d'après l'écart mesuré avec l'original :
 * - si le dessin a de vrais gros pixels, Depix à l'identique (restoreGrid) : une couleur par gros pixel ;
 * - sinon (dessin fin, trait d'un pixel), une grille de 1 px : palette limitée et alpha franc seulement ;
 * - si même cela se voit, null : l'image est gardée telle quelle.
 */
export function bestPixelize(img: Rgba): { image: Rgba; mode: 'grille' | 'pixel' } | null {
  const fits = (out: Rgba) => {
    const gap = conversionGap(img, out);
    return gap.shape <= MAX_GAP.shape && gap.color <= MAX_GAP.color;
  };
  const restored = restoreGrid(img, 128);
  if (restored && fits(restored)) return { image: restored, mode: 'grille' };
  const flat = pixelizeImage(img, { block: 1, colors: 160 });
  return fits(flat) ? { image: flat, mode: 'pixel' } : null;
}

/**
 * Part des pixels visibles semi-transparents À L'INTÉRIEUR du dessin (lueurs, effets, fumée), sans compter le
 * bord adouci d'un sprite (pixel semi-transparent qui touche le vide). Au-delà de SOFT_LIMIT, l'image vit de sa
 * transparence en dégradé : la passer en alpha franc la détruirait.
 */
export const SOFT_LIMIT = 0.1;
export function softShare(img: Rgba): number {
  const { width: w, height: h, data: d } = img;
  const alpha = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]!);
  let visible = 0;
  let soft = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = alpha(x, y);
      if (!a) continue;
      visible++;
      // le bruit de compression (alpha 1 à 3, ou 252 à 254) ne compte pas : seule une vraie transparence
      if (a > 24 && a < 232 && alpha(x - 1, y) && alpha(x + 1, y) && alpha(x, y - 1) && alpha(x, y + 1))
        soft++;
    }
  return visible ? soft / visible : 0;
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
