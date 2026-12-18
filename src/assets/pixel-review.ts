/* Réglages du passage en vrai pixel art à l'import d'une planche, et la conversion qu'ils donnent. L'atelier
   montre l'avant et l'après ; si aucun réglage ne donne un résultat propre, « garder l'original » enregistre
   la planche telle quelle et la marque à retravailler (a-retravailler.json) : Claude la reprend lui-même à
   l'intégration. Sans DOM : testable tel quel. */
import type { SheetFamily } from '../catalog/anim-types';
import {
  conversionGap,
  MAX_GAP,
  pixelizeImage,
  restoreGrid,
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

/** Couleurs proposées, pour tous les looks : assez pour ne rien perdre des ombrages du dessin. */
export const COLOR_CHOICES: readonly number[] = [32, 64, 96, 128, 160, 256];

/** Couleurs par défaut (celles du retraitement de la banque, scripts/alleger.ts). */
const FINE_COLORS = 160;

/** La famille ne change plus rien : 8 bits, 16 bits et 32 bits gardent la grille de leur dessin. */
export const choicesFor = (_family?: SheetFamily): readonly number[] => COLOR_CHOICES;

export const defaultSettings = (_family?: SheetFamily): PixelSettings => ({
  colors: FINE_COLORS,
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

const SOFT = 'La planche vit de sa transparence en dégradé (lueurs, fumée) : l’alpha franc peut l’abîmer';
const VISIBLE = 'L’écart avec l’original se voit : essaie plus de couleurs, ou garde l’original';

/**
 * Planche rangée → la même en vrai pixel art, quel que soit son look : Depix à l'identique si le dessin a de
 * vrais gros pixels (et `detect`), sinon grille de 1 px (palette limitée et alpha franc seulement).
 */
export function convertSheet(img: Rgba, _shape: SheetShape, settings: PixelSettings): Conversion {
  const { colors, detect, clean } = settings;
  let warning: string | null = null;
  // 8 bits compris : la grille du dessin est retrouvée à sa vraie taille, jamais réduite à une grille fixe
  // (une grille fixe de 4 px faisait perdre les traits des dessins 8 bits détaillés)
  const restored = detect ? restoreGrid(img, colors, clean) : null;
  const flat = () => pixelizeImage(img, { block: 1, colors, clean });
  const image = restored && fits(img, restored) ? restored : flat();
  const gap = conversionGap(img, image);
  if (softShare(img) > SOFT_LIMIT) warning = SOFT;
  if (!warning && !fits(img, image)) warning = VISIBLE;
  return { image, warning, gap };
}

function fits(before: Rgba, after: Rgba): boolean {
  const gap = conversionGap(before, after);
  return gap.shape <= MAX_GAP.shape && gap.color <= MAX_GAP.color;
}
