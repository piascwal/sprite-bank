/* Découpe d'une planche d'animation générée (fond déjà retiré) : l'IA ne place jamais les images sur une
   grille exacte. On retrouve les lignes, puis les images de chaque ligne, grâce aux bandes de fond vide
   qui les séparent, et on les range dans une grille régulière : une ligne par animation, chaque image
   centrée sur la masse du personnage et posée sur la ligne de sol de sa ligne d'origine (un saut garde
   sa hauteur). Sans DOM : testable tel quel. */
import type { SheetAnimation } from '../catalog/anim-types';
import { markFlipped, separateComponents, splitJoined } from './sheet-repair';

export interface Rect {
  x0: number;
  y0: number;
  /** Exclusif. */
  x1: number;
  /** Exclusif. */
  y1: number;
}

/** Une image trouvée sur la planche, avec le centre horizontal de sa masse. */
export interface Frame extends Rect {
  cx: number;
  /** Retournée par l'IA : à redessiner en miroir. */
  flip?: boolean;
  /** Recoupée dans un bloc de plusieurs images collées. */
  split?: boolean;
  /** Ses seuls pixels (RGBA, taille de la boîte), quand une voisine déborde dans sa boîte. */
  own?: { data: Uint8ClampedArray; w: number; h: number };
}

/** Ce qu'on attend d'une ligne : chaque mouvement, son identifiant et son nombre d'images. */
export interface ExpectedSegment {
  anim: string;
  label: string;
  frames: number;
  fps: number;
  loop?: boolean;
}

export interface Placement {
  src: Rect;
  /** À dessiner en miroir (image retournée par l'IA). */
  flip?: boolean;
  /** Pixels propres à l'image (sinon : la zone `src` de la planche). */
  own?: Frame['own'];
  /** Coin haut gauche de l'image dans la grille rangée. */
  dx: number;
  dy: number;
}

export interface SheetLayout {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  placements: Placement[];
  animations: SheetAnimation[];
  warnings: string[];
}

/** Opacité au-dessus de laquelle un pixel compte comme dessiné. */
const ALPHA_MIN = 40;
/** Une ligne ou une colonne de pixels n'est « occupée » qu'avec au moins ce nombre de pixels (bruit). */
const NOISE = 2;
/** Un bloc moins massif que cette part du plus gros est ignoré (texte, poussières). */
const SMALL = 0.04;
/** Marge autour de chaque image dans la grille rangée. */
const PAD = 4;

type Run = { start: number; end: number; mass: number };

/** Plages consécutives où le profil est occupé. */
function runsOf(profile: ArrayLike<number>): Run[] {
  const runs: Run[] = [];
  let current: Run | null = null;
  for (let i = 0; i < profile.length; i++) {
    if (profile[i]! >= NOISE) {
      current ??= { start: i, end: i, mass: 0 };
      current.end = i + 1;
      current.mass += profile[i]!;
    } else if (current) {
      runs.push(current);
      current = null;
    }
  }
  if (current) runs.push(current);
  return runs;
}

/** Retire les blocs trop petits, puis fusionne les plus proches jusqu'à en avoir `count` au plus. */
function settle(runs: Run[], count: number): Run[] {
  const max = Math.max(0, ...runs.map((r) => r.mass));
  const kept = runs.filter((r) => r.mass >= max * SMALL);
  while (kept.length > count) {
    let best = 0;
    for (let i = 1; i < kept.length - 1; i++) {
      if (kept[i + 1]!.start - kept[i]!.end < kept[best + 1]!.start - kept[best]!.end) best = i;
    }
    const [a, b] = [kept[best]!, kept[best + 1]!];
    kept.splice(best, 2, { start: a.start, end: b.end, mass: a.mass + b.mass });
  }
  return kept;
}

const opaque = (alpha: ArrayLike<number>, w: number, x: number, y: number) =>
  alpha[(y * w + x) * 4 + 3]! > ALPHA_MIN;

/** Resserre une zone sur ses pixels, en ne gardant que le bloc vertical principal (sans le texte au-dessus). */
function frameIn(alpha: ArrayLike<number>, w: number, zone: Rect): Frame | null {
  const rows = new Array<number>(zone.y1 - zone.y0).fill(0);
  for (let y = zone.y0; y < zone.y1; y++)
    for (let x = zone.x0; x < zone.x1; x++) if (opaque(alpha, w, x, y)) rows[y - zone.y0]!++;
  const runs = runsOf(rows);
  const main = runs.reduce<Run | null>((a, r) => (!a || r.mass > a.mass ? r : a), null);
  if (!main) return null;
  const kept = runs.filter((r) => r.mass >= main.mass * 0.2);
  const y0 = zone.y0 + Math.min(...kept.map((r) => r.start));
  const y1 = zone.y0 + Math.max(...kept.map((r) => r.end));
  let x0 = zone.x1;
  let x1 = zone.x0;
  let sum = 0;
  let mass = 0;
  for (let y = y0; y < y1; y++)
    for (let x = zone.x0; x < zone.x1; x++) {
      if (!opaque(alpha, w, x, y)) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x + 1);
      sum += x;
      mass++;
    }
  return mass ? { x0, y0, x1, y1, cx: sum / mass } : null;
}

/**
 * Trouve les images de la planche, ligne par ligne.
 * @param rgba pixels RGBA (le fond est transparent)
 * @param expected nombre d'images attendu sur chaque ligne
 */
export function findFrames(rgba: ArrayLike<number>, w: number, h: number, expected: number[]): Frame[][] {
  const profileY = new Array<number>(h).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque(rgba, w, x, y)) profileY[y]!++;
  const bands = settle(runsOf(profileY), expected.length);
  if (bands.length < expected.length)
    throw new Error(
      `${bands.length} ligne(s) trouvée(s) au lieu de ${expected.length} : les lignes de la planche se touchent ou se chevauchent`,
    );
  return bands.map((band, row) => {
    const profileX = new Array<number>(w).fill(0);
    for (let y = band.start; y < band.end; y++)
      for (let x = 0; x < w; x++) if (opaque(rgba, w, x, y)) profileX[x]!++;
    const columns = settle(runsOf(profileX), expected[row]!);
    const found = columns
      .map((c) => frameIn(rgba, w, { x0: c.start, x1: c.end, y0: band.start, y1: band.end }))
      .filter((f): f is Frame => !!f);
    const { frames } = splitJoined(
      found,
      expected[row]!,
      (zone) => profileX.slice(zone.x0, zone.x1),
      (zone) => frameIn(rgba, w, { ...zone, y0: band.start, y1: band.end }),
      (zone) => separateComponents(rgba, w, zone),
    );
    markFlipped(rgba, w, frames);
    return frames;
  });
}

/** Range les images trouvées en grille régulière : une ligne par animation. */
export function layoutFrames(found: Frame[][], rows: ExpectedSegment[][]): SheetLayout {
  const warnings: string[] = [];
  const sequences = new Map<string, { seg: ExpectedSegment; frames: { f: Frame; baseline: number }[] }>();
  found.forEach((frames, r) => {
    const segments = rows[r] ?? [];
    const want = segments.reduce((sum, s) => sum + s.frames, 0);
    if (frames.length !== want)
      warnings.push(`Ligne ${r + 1} : ${frames.length} image(s) trouvée(s) au lieu de ${want}`);
    const split = frames.filter((f) => f.split).length;
    if (split) warnings.push(`Ligne ${r + 1} : ${split} image(s) recoupée(s) (images collées), à vérifier`);
    frames.forEach((f, i) => {
      if (f.flip) warnings.push(`Ligne ${r + 1} : image ${i + 1} retournée, remise à l'endroit`);
    });
    const baseline = Math.max(...frames.map((f) => f.y1));
    let next = 0;
    segments.forEach((s, k) => {
      // la dernière animation de la ligne prend ce qui reste (si l'IA a ajouté ou oublié une image)
      const take =
        k === segments.length - 1 ? frames.length - next : Math.min(s.frames, frames.length - next);
      const entry = sequences.get(s.anim) ?? { seg: s, frames: [] };
      entry.frames.push(...frames.slice(next, next + take).map((f) => ({ f, baseline })));
      sequences.set(s.anim, entry);
      next += take;
    });
  });
  const all = [...sequences.values()].flatMap((s) => s.frames);
  const up = Math.max(1, ...all.map(({ f, baseline }) => baseline - f.y0));
  const half = Math.max(1, ...all.map(({ f }) => Math.max(f.cx - f.x0, f.x1 - f.cx)));
  const frameWidth = Math.ceil(half * 2) + PAD * 2;
  const frameHeight = up + PAD * 2;
  const placements: Placement[] = [];
  const animations: SheetAnimation[] = [];
  for (const { seg, frames } of sequences.values()) {
    if (!frames.length) {
      warnings.push(`« ${seg.label} » : aucune image trouvée`);
      continue;
    }
    const row = animations.length;
    animations.push({
      name: seg.anim,
      label: seg.label,
      row,
      frames: frames.length,
      fps: seg.fps,
      loop: seg.loop ?? false,
    });
    frames.forEach(({ f, baseline }, i) =>
      placements.push({
        src: { x0: f.x0, y0: f.y0, x1: f.x1, y1: f.y1 },
        ...(f.flip ? { flip: true } : {}),
        ...(f.own ? { own: f.own } : {}),
        // retournée, l'image a son côté droit à gauche
        dx: Math.round(i * frameWidth + PAD + half - (f.flip ? f.x1 - f.cx : f.cx - f.x0)),
        dy: Math.round(row * frameHeight + PAD + up - (baseline - f.y0)),
      }),
    );
  }
  const columns = Math.max(1, ...animations.map((a) => a.frames));
  return { frameWidth, frameHeight, columns, placements, animations, warnings };
}
