/* Remise au gabarit commun (sheet-norm.ts) d'une planche déjà rangée en grille, mais d'avant le gabarit :
   planche importée sur l'appareil et pas encore exportée, ou planche ancienne de la banque. Chaque case
   est relue telle quelle (ses pixels, sans rien trier), puis rangée comme une planche importée. */
import { sheetSubject } from '../catalog/anim-style';
import type { SheetEntry } from '../catalog/anim-types';
import { ANIM_NORM, normFor, VEHICLE_FRAME_WIDTH } from './sheet-norm';
import { gridOf, renderLayout } from './sheet-import';
import { layoutFrames, type Frame, type Rect } from './sheet-slicer';

/** Ancienne marge sous les pieds, dans les planches d'avant le gabarit. */
const OLD_PAD = 4;
const ALPHA_MIN = 40;

/** La planche suit-elle déjà le gabarit ? */
export const isNormalized = (entry: SheetEntry): boolean =>
  (entry.frameWidth === ANIM_NORM.frameWidth || entry.frameWidth === VEHICLE_FRAME_WIDTH) &&
  entry.frameHeight === ANIM_NORM.frameHeight &&
  entry.sol === ANIM_NORM.ground &&
  entry.hauteurDebout === normFor(entry.family).standing;

/** Boîte et centre de masse de tous les pixels dessinés d'une case. */
function cellFrame(rgba: ArrayLike<number>, w: number, cell: Rect): Frame | null {
  let x0 = cell.x1;
  let y0 = cell.y1;
  let x1 = cell.x0;
  let y1 = cell.y0;
  let sum = 0;
  let mass = 0;
  for (let y = cell.y0; y < cell.y1; y++)
    for (let x = cell.x0; x < cell.x1; x++) {
      if (rgba[(y * w + x) * 4 + 3]! <= ALPHA_MIN) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1);
      y1 = Math.max(y1, y + 1);
      sum += x;
      mass++;
    }
  return mass ? { x0, y0, x1, y1, cx: sum / mass } : null;
}

/**
 * Range au gabarit une planche déjà rangée.
 * @param sheetId identifiant de la planche (pour savoir si elle montre le personnage, un effet ou un animal)
 */
export function renormalizeSheet(
  image: HTMLCanvasElement,
  entry: SheetEntry,
  sheetId: string,
): { canvas: HTMLCanvasElement; entry: SheetEntry; warnings: string[] } {
  const { frameWidth: fw, frameHeight: fh } = entry;
  const rgba = image.getContext('2d')!.getImageData(0, 0, image.width, image.height).data;
  const animations = [...entry.animations].sort((a, b) => a.row - b.row);
  const found = animations.map((a) => {
    const frames: Frame[] = [];
    for (let i = 0; i < a.frames; i++) {
      const cell = { x0: i * fw, y0: a.row * fh, x1: (i + 1) * fw, y1: (a.row + 1) * fh };
      const f = cellFrame(rgba, image.width, cell);
      if (f) frames.push(f);
    }
    return frames;
  });
  const rows = animations.map((a) => [
    { anim: a.name, label: a.label, frames: a.frames, fps: a.fps, loop: a.loop },
  ]);
  const layout = layoutFrames(found, rows, {
    subject: sheetSubject(sheetId),
    baselines: animations.map((a) => (a.row + 1) * fh - OLD_PAD),
  });
  return {
    canvas: renderLayout(image, layout),
    entry: { ...entry, ...gridOf(layout), animations: layout.animations },
    warnings: layout.warnings,
  };
}
