/* Gabarit commun des planches d'animation (animations/norme.json) : toutes les planches, de tous les
   personnages, ont la même case, le personnage debout y a la même taille et ses pieds touchent la même
   ligne de sol. Un jeu les utilise donc telles quelles, sans retouche.
   L'IA dessine le personnage à une taille différente d'une planche à l'autre, parfois même d'une ligne à
   l'autre : on mesure sa taille debout sur chaque ligne (hauteur des images, corrigée par la posture du
   mouvement, voir catalog/anim-heights.ts) pour en déduire l'échelle. Sans DOM : testable tel quel. */
import norme from '../../animations/norme.json';
import { animHeight } from '../catalog/anim-heights';
import type { SheetFamily, SheetSubject } from '../catalog/anim-types';

export interface AnimNorm {
  frameWidth: number;
  frameHeight: number;
  /** Hauteur du personnage debout, en pixels. */
  standing: number;
  /** Ligne de sol, depuis le haut de la case : les pieds d'un personnage au sol s'y posent. */
  ground: number;
}

export const ANIM_NORM: AnimNorm = {
  frameWidth: norme.frameWidth,
  frameHeight: norme.frameHeight,
  standing: norme.hauteurDebout,
  ground: norme.sol,
};

/** Look 8 bits : même case et même sol, personnage debout de 40 pixels de dessin (voir pixel-grid.ts). */
export const PIXEL8_NORM: AnimNorm = { ...ANIM_NORM, standing: norme.pixel8.hauteurDebout };
/** Taille, en pixels de la planche, d'un pixel du dessin 8 bits. */
export const PIXEL8_PIXEL: number = norme.pixel8.pixel;

/** Largeur de case des planches avec véhicule dessiné (norme.vehicule). */
export const VEHICLE_FRAME_WIDTH: number = norme.vehicule.frameWidth;
/** Planches avec véhicule dessiné (doit suivre le catalogue : vérifié par les tests). */
export const VEHICLE_SHEET_IDS: readonly string[] = norme.vehicule.planches;

/** Le gabarit d'une famille de planches ; case élargie si le véhicule est dessiné. */
export function normFor(family: SheetFamily, vehicle = false): AnimNorm {
  const norm = family === 'pixel8' ? PIXEL8_NORM : ANIM_NORM;
  return vehicle ? { ...norm, frameWidth: VEHICLE_FRAME_WIDTH } : norm;
}

/** Une ligne dessinée à une taille qui s'écarte de plus de cette part du reste de la planche est remise à
    la taille commune à part (l'IA dessine parfois une ligne plus petite). */
export const ROW_TOLERANCE = 0.1;
/** Au-delà de cet écart avec le reste de la planche, ce n'est plus un dessin plus petit ou plus grand, mais
    une posture que la table des hauteurs ne connaît pas (src/catalog/anim-heights.ts). */
export const POSTURE_LIMIT = 0.4;
/** Marge gardée autour d'un effet ou d'un animal mis à l'échelle de la case. */
const MARGIN = 4;

/** Une image d'une ligne d'origine : sa hauteur, son extension au-dessus du sol et de part et d'autre. */
export interface MeasuredFrame {
  anim: string;
  height: number;
  up: number;
  left: number;
  right: number;
}

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(mid)]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};

/** Taille debout estimée d'après les images d'une ligne, ou null si aucun mouvement ne permet de la mesurer. */
function standingOf(frames: MeasuredFrame[]): number | null {
  const sizes = frames.filter((f) => animHeight(f.anim) > 0).map((f) => f.height / animHeight(f.anim));
  return sizes.length ? median(sizes) : null;
}

/**
 * Échelle de chaque ligne d'origine de la planche, pour la ramener au gabarit.
 * @param rows les images de chaque ligne de la planche générée
 */
export function rowScales(
  rows: MeasuredFrame[][],
  subject: SheetSubject = 'personnage',
  norm: AnimNorm = ANIM_NORM,
  tallest?: number,
): { scales: number[]; warnings: string[] } {
  const all = rows.flat();
  if (!all.length) return { scales: rows.map(() => 1), warnings: [] };
  if (tallest) return vehicleScales(rows, all, tallest, norm);
  if (subject !== 'personnage') {
    // un effet ou un animal n'a pas de taille debout : il est seulement réduit s'il dépasse de la case
    const up = Math.max(...all.map((f) => f.up));
    const side = Math.max(...all.map((f) => Math.max(f.left, f.right)));
    const k = Math.min(1, (norm.ground - MARGIN) / up, (norm.frameWidth / 2 - MARGIN) / side);
    return { scales: rows.map(() => k), warnings: [] };
  }
  const warnings: string[] = [];
  // toutes les images comptent : une ligne de 8 images pèse plus qu'une ligne de 4
  const sheet = standingOf(all) ?? Math.max(...all.map((f) => f.height));
  const scales = rows.map((frames, r) => {
    const own = standingOf(frames);
    if (own === null || Math.abs(own / sheet - 1) <= ROW_TOLERANCE) return norm.standing / sheet;
    if (Math.abs(own / sheet - 1) > POSTURE_LIMIT) {
      // un tel écart vient d'une posture que la table des hauteurs ne connaît pas (couché, en boule…) : la
      // ligne garde la taille du reste de la planche plutôt que d'être agrandie ou réduite à tort
      warnings.push(
        `Ligne ${r + 1} : posture inhabituelle (taille ${Math.round((own / sheet) * 100)} % du reste), taille commune gardée`,
      );
      return norm.standing / sheet;
    }
    const gap = Math.round((own / sheet - 1) * 100);
    warnings.push(
      `Ligne ${r + 1} : personnage dessiné ${Math.abs(gap)} % plus ${gap < 0 ? 'petit' : 'grand'} que sur le reste de la planche, remis à la taille commune`,
    );
    return norm.standing / own;
  });
  return { scales, warnings };
}

/**
 * Planche avec véhicule dessiné : le véhicule fausse la taille du personnage, ligne par ligne. Une seule
 * échelle pour toute la planche, d'après l'image la plus haute (`tallest` fois la taille debout : le cavalier
 * sur son cheval, le personnage debout à côté de sa voiture), réduite si une image déborde de la case.
 */
function vehicleScales(rows: MeasuredFrame[][], all: MeasuredFrame[], tallest: number, norm: AnimNorm) {
  const k = (tallest * norm.standing) / Math.max(...all.map((f) => f.height));
  const side = Math.max(...all.map((f) => Math.max(f.left, f.right)));
  const up = Math.max(...all.map((f) => f.up));
  const fit = Math.min(k, (norm.frameWidth / 2 - MARGIN) / side, (norm.ground - MARGIN) / up);
  const warnings =
    fit < k * 0.98
      ? [`Véhicule trop grand pour la case : planche réduite de ${Math.round((1 - fit / k) * 100)} %`]
      : [];
  return { scales: rows.map(() => fit), warnings };
}
