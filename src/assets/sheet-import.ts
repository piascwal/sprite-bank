/* Import d'une planche d'animation générée : fond magenta retiré, images retrouvées et rangées en grille
   régulière au gabarit commun (sheet-slicer.ts, sheet-norm.ts), puis encodée. Le résultat est prêt pour animations/<perso>/.
   Import à la main : prepareSheet, puis réglages avant/après (ui/pixel-review.ts), puis finishSheet. */
import { rowFrames, type SheetEntry, type SheetSpec } from '../catalog/anim-types';
import { loadImage, removeMagentaBackground } from './chroma-key';
import { encodeImage, extensionOf } from './image-codec';
import { pixelizeSheet, sheetGrid } from './pixel-grid';
import { ANIM_NORM, normFor, type AnimNorm } from './sheet-norm';
import { POSES_CLES } from '../catalog/prompts-eprouves';
import { findFrames, findKeyPoses, keyPoseRows, layoutFrames, type SheetLayout } from './sheet-slicer';

/** Plus grand côté gardé de l'image générée avant découpe. */
const SOURCE_MAX_SIDE = 2400;

export interface ImportedSheet {
  blob: Blob;
  entry: SheetEntry;
  warnings: string[];
  /** « Garder l'original » : aucun réglage n'a donné un vrai pixel art propre, Claude la retravaillera. */
  retravailler?: boolean;
  /** Image générée d'origine, gardée quand l'import a des alertes : exportée à part (import-sources.ts). */
  source?: Blob;
}

/** Planche rangée au gabarit de sa famille, pas encore convertie ni encodée. */
export interface PreparedSheet {
  canvas: HTMLCanvasElement;
  /** Fiche de la planche, sans son nom de fichier (il dépend de l'encodage). */
  entry: Omit<SheetEntry, 'file'>;
  warnings: string[];
}

/**
 * Retire le fond, retrouve les images et les range au gabarit de la famille de la planche (8 bits : rendu au
 * plus proche voisin, prêt pour le vrai pixel art).
 * @param pixel8Norm gabarit 8 bits si la planche en est (le panier combiné range tout au gabarit commun).
 */
export async function prepareSheet(
  file: Blob,
  sheet: SheetSpec,
  style: string,
  pixel8Norm = sheet.family === 'pixel8',
): Promise<PreparedSheet> {
  const url = URL.createObjectURL(file);
  try {
    const keyed = removeMagentaBackground(await loadImage(url), SOURCE_MAX_SIDE);
    const pixels = keyed.getContext('2d')!.getImageData(0, 0, keyed.width, keyed.height).data;
    const groups = rowFrames(sheet);
    const expected = groups.map((row) => row.reduce((a, b) => a + b, 0));
    const found = POSES_CLES.has(sheet.id)
      ? keyPoseRows(findKeyPoses(pixels, keyed.width, keyed.height, sheet.rows.flat().length), sheet.rows)
      : findFrames(pixels, keyed.width, keyed.height, expected, groups);
    const vehicle = !!sheet.vehicle;
    // le panier combiné range tout au gabarit commun (32 bits), sans case élargie (pas de véhicule au panier)
    const norm = normFor(pixel8Norm ? sheet.family : 'vie', vehicle);
    const tallest = sheet.vehicle?.tallest;
    const layout = layoutFrames(found, sheet.rows, { subject: sheet.subject, norm, tallest });
    const entry: Omit<SheetEntry, 'file'> = {
      label: sheet.label,
      family: sheet.family,
      view: sheet.view,
      regard: sheet.view === 'cote' || sheet.view === 'dessus' ? 'droite' : 'une ligne par direction',
      ...gridOf(layout, norm),
      animations: layout.animations,
      ...(sheet.family === 'style' ? { style } : {}),
      updated: Date.now(),
    };
    // rangée en douceur pour tous les looks : un plus-proche-voisin réduit fait sauter des pixels du dessin
    return { canvas: renderLayout(keyed, layout), entry, warnings: layout.warnings };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Encode une planche préparée (convertie ou non) : vrai pixel art ou original gardé, toujours sans perte
 * (PNG), pour qu'aucun pixel ne bave avant l'intégration.
 */
export async function finishSheet(
  sheetId: string,
  prepared: PreparedSheet,
  canvas: HTMLCanvasElement = prepared.canvas,
  extra: { warnings?: string[]; retravailler?: boolean } = {},
): Promise<ImportedSheet> {
  const blob = await encodeImage(canvas, 'pixel');
  return {
    blob,
    entry: { ...prepared.entry, file: `${sheetId}.${extensionOf(blob)}` },
    warnings: [...prepared.warnings, ...(extra.warnings ?? [])],
    ...(extra.retravailler ? { retravailler: true } : {}),
  };
}

/**
 * Import sans réglages (panier combiné) : préparée, puis convertie en vrai pixel art si c'est une planche 8 bits.
 * @param pixelize ramener la planche en vrai pixel art (par défaut : les planches du look 8 bits). Le panier
 * combiné le fait planche par planche, après l'avoir partagée.
 */
export async function importSheet(
  file: Blob,
  sheet: SheetSpec,
  style: string,
  pixelize = false,
): Promise<ImportedSheet> {
  const prepared = await prepareSheet(file, sheet, style, pixelize);
  const warnings: string[] = [];
  if (pixelize) {
    const { frameWidth, frameHeight } = prepared.entry;
    const done = pixelizeCanvas(prepared.canvas, frameWidth, frameHeight);
    if (done.warning) warnings.push(done.warning);
  }
  if (pixelize) return finishSheet(sheet.id, prepared, prepared.canvas, { warnings });
  const blob = await encodeImage(prepared.canvas, 'sprite');
  return {
    blob,
    entry: { ...prepared.entry, file: `${sheet.id}.${extensionOf(blob)}` },
    warnings: prepared.warnings,
  };
}

/** Ce que la fiche dit du gabarit de la planche. */
export const gridOf = (layout: SheetLayout, norm: AnimNorm = ANIM_NORM) => ({
  frameWidth: layout.frameWidth,
  frameHeight: layout.frameHeight,
  sol: layout.ground,
  hauteurDebout: norm.standing,
});

/**
 * Planche rangée → la même en vrai pixel art (modifiée sur place) (pixel-grid.ts) : grille fixe, palette commune, alpha franc.
 * @param zoom mise à l'échelle autour des pieds (planche rangée au gabarit commun → gabarit 8 bits).
 */
export function pixelizeCanvas(
  canvas: HTMLCanvasElement,
  frameWidth: number,
  frameHeight: number,
  zoom = 1,
): { canvas: HTMLCanvasElement; warning?: string } {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const { width, height, data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { regular } = sheetGrid({ width, height, data }, frameWidth, frameHeight);
  const { image } = pixelizeSheet({ width, height, data }, { frameWidth, frameHeight, zoom });
  ctx.putImageData(new ImageData(new Uint8ClampedArray(image.data), width, height), 0, 0);
  return regular
    ? { canvas }
    : {
        canvas,
        warning:
          'Pas de gros pixels réguliers (dessin trop détaillé ou pixels de tailles mélangées) : le passage en vrai pixel art peut déformer le dessin, mieux vaut régénérer la planche',
      };
}

/**
 * Dessine la planche rangée : chaque image à son échelle, sans jamais déborder sur sa voisine.
 * @param crisp au plus proche voisin, sans lissage (pixel art : aucune couleur inventée entre deux pixels).
 */
export function renderLayout(
  source: CanvasImageSource,
  layout: SheetLayout,
  crisp = false,
): HTMLCanvasElement {
  const { frameWidth, frameHeight } = layout;
  const out = document.createElement('canvas');
  out.width = frameWidth * layout.columns;
  out.height = frameHeight * layout.animations.length;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = !crisp;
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
