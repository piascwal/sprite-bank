/* Import d'une planche d'animation générée : fond magenta retiré, images retrouvées et rangées en grille
   régulière au gabarit commun (sheet-slicer.ts, sheet-norm.ts), puis encodée. Le résultat est prêt pour animations/<perso>/. */
import { rowFrames, type SheetEntry, type SheetSpec } from '../catalog/anim-types';
import { loadImage, removeMagentaBackground } from './chroma-key';
import { encodeImage, extensionOf } from './image-codec';
import { ANIM_NORM } from './sheet-norm';
import { findFrames, layoutFrames, type SheetLayout } from './sheet-slicer';

/** Plus grand côté gardé de l'image générée avant découpe. */
const SOURCE_MAX_SIDE = 2400;

export interface ImportedSheet {
  blob: Blob;
  entry: SheetEntry;
  warnings: string[];
}

export async function importSheet(file: Blob, sheet: SheetSpec, style: string): Promise<ImportedSheet> {
  const url = URL.createObjectURL(file);
  try {
    const keyed = removeMagentaBackground(await loadImage(url), SOURCE_MAX_SIDE);
    const pixels = keyed.getContext('2d')!.getImageData(0, 0, keyed.width, keyed.height).data;
    const expected = rowFrames(sheet).map((row) => row.reduce((a, b) => a + b, 0));
    const found = findFrames(pixels, keyed.width, keyed.height, expected);
    const layout = layoutFrames(found, sheet.rows, { subject: sheet.subject });
    const blob = await encodeImage(renderLayout(keyed, layout), 'sprite');
    const entry: SheetEntry = {
      file: `${sheet.id}.${extensionOf(blob)}`,
      label: sheet.label,
      family: sheet.family,
      view: sheet.view,
      regard: sheet.view === 'cote' || sheet.view === 'dessus' ? 'droite' : 'une ligne par direction',
      ...gridOf(layout),
      animations: layout.animations,
      ...(sheet.family === 'style' ? { style } : {}),
      updated: Date.now(),
    };
    return { blob, entry, warnings: layout.warnings };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Ce que la fiche dit du gabarit de la planche. */
export const gridOf = (layout: SheetLayout) => ({
  frameWidth: layout.frameWidth,
  frameHeight: layout.frameHeight,
  sol: layout.ground,
  hauteurDebout: ANIM_NORM.standing,
});

/** Dessine la planche rangée : chaque image à son échelle, sans jamais déborder sur sa voisine. */
export function renderLayout(source: CanvasImageSource, layout: SheetLayout): HTMLCanvasElement {
  const { frameWidth, frameHeight } = layout;
  const out = document.createElement('canvas');
  out.width = frameWidth * layout.columns;
  out.height = frameHeight * layout.animations.length;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  for (const { src, dx, dy, col, row, scale, flip, own } of layout.placements) {
    const w = src.x1 - src.x0;
    const h = src.y1 - src.y0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(col * frameWidth, row * frameHeight, frameWidth, frameHeight);
    ctx.clip();
    if (flip) {
      // miroir autour de l'emplacement de l'image
      ctx.translate(dx * 2 + w * scale, 0);
      ctx.scale(-1, 1);
    }
    if (own) ctx.drawImage(ownCanvas(own), 0, 0, w, h, dx, dy, w * scale, h * scale);
    else ctx.drawImage(source, src.x0, src.y0, w, h, dx, dy, w * scale, h * scale);
    ctx.restore();
  }
  return out;
}

/** Les pixels propres d'une image recoupée, dans un canvas. */
function ownCanvas(own: { data: Uint8ClampedArray; w: number; h: number }): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = own.w;
  canvas.height = own.h;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(own.data), own.w, own.h), 0, 0);
  return canvas;
}

/** Dessine l'image `frame` de l'animation `row` d'une planche rangée, centrée dans un canvas. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  entry: SheetEntry,
  row: number,
  frame: number,
  x: number,
  y: number,
  scale: number,
): void {
  const { frameWidth: w, frameHeight: h } = entry;
  ctx.drawImage(image, frame * w, row * h, w, h, x, y, w * scale, h * scale);
}
