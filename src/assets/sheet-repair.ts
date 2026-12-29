/* Réparations d'une planche générée, après la découpe (sheet-slicer.ts) :
   - images collées : l'IA serre parfois deux images jusqu'à ce qu'elles se touchent ; un bloc bien plus
     large que les autres est recoupé au creux du profil, là où il y a le moins de pixels ;
   - image retournée : l'IA dessine parfois une image tournée du mauvais côté ; une image qui ressemble
     davantage à ses voisines une fois retournée est marquée pour être redessinée en miroir.
   Sans DOM : testable tel quel. */
import type { Frame, Rect } from './sheet-slicer';

/** Un bloc plus large que cette part de la largeur habituelle contient probablement plusieurs images. */
const WIDE = 1.7;
/** Taille de la silhouette réduite qui sert à comparer les images entre elles. */
const GRID_W = 12;
const GRID_H = 16;
/** Une image est retournée si son miroir ressemble beaucoup plus aux autres qu'elle-même (mesuré : 0,24 pour une
    vraie image retournée, 0,58 à 0,72 pour un coup de poing de face qui change de bras). */
const FLIP_RATIO = 0.45;
/** En dessous de cette asymétrie moyenne, la ligne est vue de face ou de dos : rien à retourner. */
const ASYMMETRIC = 0.45;

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

/** Opacité au-dessus de laquelle un pixel compte (comme dans la découpe). */
const ALPHA_MIN = 40;
/** Un morceau plus petit que cette part du plus gros est rattaché au morceau le plus proche. */
const CRUMB = 0.08;

/** Numérote les morceaux de pixels qui se touchent (8 voisins) dans une zone ; `sizes[id]` = pixels du morceau. */
function labelPixels(rgba: ArrayLike<number>, w: number, zone: Rect): { label: Int32Array; sizes: number[] } {
  const zw = zone.x1 - zone.x0;
  const zh = zone.y1 - zone.y0;
  const label = new Int32Array(zw * zh);
  const sizes: number[] = [0];
  const stack: number[] = [];
  for (let start = 0; start < label.length; start++) {
    if (
      label[start] ||
      rgba[((zone.y0 + Math.floor(start / zw)) * w + zone.x0 + (start % zw)) * 4 + 3]! <= ALPHA_MIN
    )
      continue;
    const id = sizes.length;
    sizes.push(0);
    label[start] = id;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop()!;
      sizes[id]!++;
      const px = p % zw;
      const py = Math.floor(p / zw);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx;
          const ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= zw || ny >= zh) continue;
          const q = ny * zw + nx;
          if (label[q] || rgba[((zone.y0 + ny) * w + zone.x0 + nx) * 4 + 3]! <= ALPHA_MIN) continue;
          label[q] = id;
          stack.push(q);
        }
    }
  }
  return { label, sizes };
}

/**
 * Sépare un bloc en morceaux de pixels qui ne se touchent pas : deux images peuvent occuper les mêmes
 * colonnes (le poing de l'une passe au-dessus du dos de l'autre) sans se toucher. Chaque morceau garde
 * ses seuls pixels (`own`), pour ne pas emporter un bout de sa voisine.
 * @returns les morceaux, de gauche à droite, ou null si le bloc est d'un seul tenant
 */
export function separateComponents(rgba: ArrayLike<number>, w: number, zone: Rect): Frame[] | null {
  const zw = zone.x1 - zone.x0;
  const zh = zone.y1 - zone.y0;
  const { label, sizes } = labelPixels(rgba, w, zone);
  const biggest = Math.max(...sizes);
  const big = sizes.map((n, id) => (n >= biggest * CRUMB ? id : 0)).filter(Boolean);
  if (big.length < 2) return null;
  // boîte et centre de chaque gros morceau ; les miettes vont au gros morceau dont le centre est le plus proche
  const box = new Map(big.map((id) => [id, { x0: zw, y0: zh, x1: 0, y1: 0, sx: 0, sy: 0, n: 0 }]));
  for (let p = 0; p < label.length; p++) {
    const b = box.get(label[p]!);
    if (b) {
      b.sx += p % zw;
      b.sy += Math.floor(p / zw);
      b.n++;
    }
  }
  const owner = new Int32Array(sizes.length);
  for (const id of big) owner[id] = id;
  const centers = big.map((id) => ({
    id,
    x: box.get(id)!.sx / box.get(id)!.n,
    y: box.get(id)!.sy / box.get(id)!.n,
  }));
  for (let p = 0; p < label.length; p++) {
    const id = label[p]!;
    if (!id || owner[id]) continue;
    const x = p % zw;
    const y = Math.floor(p / zw);
    owner[id] = centers.reduce((a, c) =>
      (c.x - x) ** 2 + (c.y - y) ** 2 < (a.x - x) ** 2 + (a.y - y) ** 2 ? c : a,
    ).id;
  }
  for (let p = 0; p < label.length; p++) {
    const b = box.get(owner[label[p]!]!);
    if (!b) continue;
    const x = p % zw;
    const y = Math.floor(p / zw);
    b.x0 = Math.min(b.x0, x);
    b.y0 = Math.min(b.y0, y);
    b.x1 = Math.max(b.x1, x + 1);
    b.y1 = Math.max(b.y1, y + 1);
  }
  return big
    .map((id) => {
      const b = box.get(id)!;
      const fw = b.x1 - b.x0;
      const fh = b.y1 - b.y0;
      const data = new Uint8ClampedArray(fw * fh * 4);
      let sum = 0;
      let n = 0;
      for (let y = b.y0; y < b.y1; y++)
        for (let x = b.x0; x < b.x1; x++) {
          if (owner[label[y * zw + x]!] !== id) continue;
          const from = ((zone.y0 + y) * w + zone.x0 + x) * 4;
          const to = ((y - b.y0) * fw + x - b.x0) * 4;
          for (let k = 0; k < 4; k++) data[to + k] = rgba[from + k]!;
          sum += x;
          n++;
        }
      return {
        x0: zone.x0 + b.x0,
        y0: zone.y0 + b.y0,
        x1: zone.x0 + b.x1,
        y1: zone.y0 + b.y1,
        cx: zone.x0 + sum / n,
        split: true,
        own: { data, w: fw, h: fh },
      } satisfies Frame;
    })
    .sort((a, b) => a.cx - b.cx);
}

/**
 * Recoupe les blocs trop larges tant qu'il manque des images à la ligne.
 * @param frameIn resserre une zone sur ses pixels (fourni par la découpe)
 * @returns les images de la ligne et le nombre de blocs recoupés
 */
export function splitJoined(
  frames: Frame[],
  expected: number,
  profileOf: (zone: Rect) => number[],
  frameIn: (zone: Rect) => Frame | null,
  componentsOf: (zone: Rect) => Frame[] | null = () => null,
): { frames: Frame[]; split: number } {
  const out = [...frames];
  let split = 0;
  while (out.length < expected) {
    const widths = out.map((f) => f.x1 - f.x0);
    // largeur habituelle d'une image : la place occupée partagée entre les images attendues (la médiane
    // se trompe quand la moitié des blocs sont des images collées)
    const typical = Math.min(median(widths), widths.reduce((a, b) => a + b, 0) / expected);
    const index = widths.indexOf(Math.max(...widths));
    const wide = out[index]!;
    const width = widths[index]!;
    if (out.length < 2 || width < typical * WIDE) break;
    // d'abord, des morceaux qui ne se touchent pas : séparation exacte
    const apart = componentsOf(wide);
    if (apart && apart.length <= expected - out.length + 1) {
      out.splice(index, 1, ...apart);
      split++;
      continue;
    }
    // sinon (images qui se chevauchent vraiment), coupe au creux du profil
    const parts = Math.min(expected - out.length + 1, Math.max(2, Math.round(width / typical)));
    const profile = profileOf(wide);
    const cuts = [wide.x0];
    for (let j = 1; j < parts; j++) {
      // le creux le plus profond autour de la coupe attendue
      const target = Math.round((width * j) / parts);
      const reach = Math.round(typical * 0.3);
      let best = target;
      for (let x = Math.max(1, target - reach); x < Math.min(width - 1, target + reach); x++)
        if (profile[x]! < profile[best]!) best = x;
      cuts.push(wide.x0 + best);
    }
    cuts.push(wide.x1);
    const pieces = cuts
      .slice(1)
      .map((x1, j) => frameIn({ x0: cuts[j]!, x1, y0: wide.y0, y1: wide.y1 }))
      .filter((f): f is Frame => !!f);
    if (pieces.length < 2) break;
    out.splice(index, 1, ...pieces.map((p) => ({ ...p, split: true })));
    split++;
  }
  return { frames: out, split };
}

/** Un canal d'un pixel de l'image (ses pixels propres si elle en a). */
const pixelAt = (rgba: ArrayLike<number>, w: number, f: Frame, x: number, y: number, k: number): number =>
  f.own ? f.own.data[((y - f.y0) * f.own.w + x - f.x0) * 4 + k]! : rgba[(y * w + x) * 4 + k]!;

/** Silhouette réduite d'une image, centrée sur sa masse ; `mirror` la retourne autour de ce centre. */
function silhouette(
  rgba: ArrayLike<number>,
  w: number,
  f: Frame,
  half: number,
  mirror: boolean,
): Float32Array {
  const grid = new Float32Array(GRID_W * GRID_H);
  const h = f.y1 - f.y0;
  for (let gy = 0; gy < GRID_H; gy++)
    for (let gx = 0; gx < GRID_W; gx++) {
      let rel = (gx + 0.5) / GRID_W - 0.5;
      if (mirror) rel = -rel;
      const x = Math.round(f.cx + rel * half * 2);
      const y = Math.round(f.y0 + ((gy + 0.5) / GRID_H) * h);
      if (x < f.x0 || x >= f.x1) continue;
      if (y >= f.y1) continue;
      const a = pixelAt(rgba, w, f, x, y, 3) / 255;
      const light =
        pixelAt(rgba, w, f, x, y, 0) + pixelAt(rgba, w, f, x, y, 1) + pixelAt(rgba, w, f, x, y, 2);
      // la luminance distingue le visage (clair) des cheveux (sombres)
      grid[gy * GRID_W + gx] = a * (0.5 + light / 1530);
    }
  return grid;
}

const total = (a: Float32Array): number => a.reduce((sum, v) => sum + v, 0);

const distance = (a: Float32Array, b: Float32Array): number =>
  a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0);

/** Repère les images tournées du mauvais côté par rapport aux autres images de la même animation. */
export function markFlipped(rgba: ArrayLike<number>, w: number, frames: Frame[]): number {
  if (frames.length < 3) return 0;
  const half = Math.max(...frames.map((f) => Math.max(f.cx - f.x0, f.x1 - f.cx)));
  const direct = frames.map((f) => silhouette(rgba, w, f, half, false));
  const mirrored = frames.map((f) => silhouette(rgba, w, f, half, true));
  // de face ou de dos, une image est presque symétrique : la retourner ne veut rien dire
  const asymmetry = frames.map((_, i) => distance(direct[i]!, mirrored[i]!) / (total(direct[i]!) || 1));
  if (median(asymmetry) < ASYMMETRIC) return 0;
  let flipped = 0;
  frames.forEach((f, i) => {
    const others = direct.filter((_, j) => j !== i);
    const asIs = median(others.map((o) => distance(direct[i]!, o)));
    const turned = median(others.map((o) => distance(mirrored[i]!, o)));
    if (turned < asIs * FLIP_RATIO) {
      f.flip = true;
      flipped++;
    }
  });
  return flipped;
}
