/* Réglages du passage en vrai pixel art à l'import d'une planche, et la conversion qu'ils donnent. L'atelier
   montre l'avant et l'après ; si aucun réglage ne donne un résultat propre, « garder l'original » enregistre
   la planche telle quelle et la marque à retravailler (a-retravailler.json) : Claude la reprend lui-même à
   l'intégration. Sans DOM : testable tel quel. */
import type { SheetFamily } from '../catalog/anim-types';
import {
  conversionGap,
  MAX_GAP,
  PIXEL8_COLORS,
  pixelizeImage,
  pixelizeSheet,
  restoreGrid,
  sheetGrid,
  softShare,
  SOFT_LIMIT,
  type Rgba,
} from './pixel-grid';

export interface PixelSettings {
  /** Nombre de couleurs de la palette commune. */
  colors: number;
  /** Chercher la grille du dessin (sinon : lecture directe sur la grille fixe, ou 1 px pour le 32 bits). */
  detect: boolean;
  /** Retirer les pixels seuls et boucher les petits trous. */
  clean: boolean;
}

/** Couleurs proposées : peu pour le 8 bits (palette de console), davantage pour le dessin fin du 32 bits. */
export const COLOR_CHOICES: Record<'pixel8' | 'fin', readonly number[]> = {
  pixel8: [16, 24, PIXEL8_COLORS, 48, 64],
  fin: [64, 96, 128, 160, 256],
};

/** Couleurs du 32 bits par défaut (celles du retraitement de la banque, scripts/alleger.ts). */
const FINE_COLORS = 160;

export const choicesFor = (family: SheetFamily): readonly number[] =>
  family === 'pixel8' ? COLOR_CHOICES.pixel8 : COLOR_CHOICES.fin;

export const defaultSettings = (family: SheetFamily): PixelSettings => ({
  colors: family === 'pixel8' ? PIXEL8_COLORS : FINE_COLORS,
  detect: true,
  clean: true,
});

export interface SheetShape {
  family: SheetFamily;
  frameWidth: number;
  frameHeight: number;
}

export interface Conversion {
  image: Rgba;
  /** Ce qui risque de se voir (null : rien à signaler). */
  warning: string | null;
  /** Écart mesuré avec l'original, pour l'afficher. */
  gap: { shape: number; color: number };
}

const IRREGULAR =
  'Pas de gros pixels réguliers (dessin trop détaillé ou pixels de tailles mélangées) : le dessin peut être déformé';
const SOFT = 'La planche vit de sa transparence en dégradé (lueurs, fumée) : l’alpha franc peut l’abîmer';
const VISIBLE = 'L’écart avec l’original se voit : essaie plus de couleurs, ou garde l’original';

/**
 * Planche rangée au gabarit de sa famille → la même en vrai pixel art, selon les réglages :
 * - 8 bits : grille fixe de 4 px, palette commune (pixelizeSheet) ;
 * - 32 bits : Depix à l'identique si le dessin a de vrais gros pixels (et `detect`), sinon grille de 1 px
 *   (palette limitée et alpha franc seulement).
 */
export function convertSheet(img: Rgba, shape: SheetShape, settings: PixelSettings): Conversion {
  const { colors, detect, clean } = settings;
  let image: Rgba;
  let warning: string | null = null;
  if (shape.family === 'pixel8') {
    const { frameWidth, frameHeight } = shape;
    image = pixelizeSheet(img, { frameWidth, frameHeight, colors, detect, clean }).image;
    if (!sheetGrid(img, frameWidth, frameHeight).regular) warning = IRREGULAR;
  } else {
    const restored = detect ? restoreGrid(img, colors, clean) : null;
    const flat = () => pixelizeImage(img, { block: 1, colors, clean });
    image = restored && fits(img, restored) ? restored : flat();
  }
  const gap = conversionGap(img, image);
  if (!warning && softShare(img) > SOFT_LIMIT) warning = SOFT;
  if (!warning && shape.family !== 'pixel8' && !fits(img, image)) warning = VISIBLE;
  return { image, warning, gap };
}

function fits(before: Rgba, after: Rgba): boolean {
  const gap = conversionGap(before, after);
  return gap.shape <= MAX_GAP.shape && gap.color <= MAX_GAP.color;
}
