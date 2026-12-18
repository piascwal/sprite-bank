/* Passe les images de la banque en vrai pixel art, plus légères (npx tsx scripts/alleger.ts [dossiers…]).
   Chaque image dessinée (poses, planches, multimon, monde, quartiers) est ramenée à une grille de pixels nets
   (src/assets/pixel-grid.ts, d'après Depix), palette limitée, alpha franc, puis enregistrée en WebP SANS
   PERTE sous le même nom : les jeux n'ont rien à changer. Une image déjà en WebP sans perte est laissée telle
   quelle (le script peut être relancé). Une image PNG venue de l'atelier (déjà convertie à l'import) est
   seulement réencodée en WebP sans perte, et sa fiche mise à jour.
   Les décors des personnages (stage*), les objets et PNJ de DKK (déjà du vrai pixel art) et les icônes ne
   sont pas touchés. Les images listées dans a-retravailler.json (« garder l'original » dans l'atelier)
   sont sautées : Claude les retravaille à la main. */
import { existsSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import sharp from 'sharp';
import {
  SOFT_LIMIT,
  bestPixelize,
  pixelizeSheet,
  sheetGrid,
  softShare,
  type Rgba,
} from '../src/assets/pixel-grid';
import { ANIM_NORM, PIXEL8_NORM } from '../src/assets/sheet-norm';
import type { AnimationsFile, SheetEntry } from '../src/catalog/anim-types';

const ROOT = join(import.meta.dirname, '..');
const FOLDERS = ['characters', 'animations', 'multimons', 'monde-multimon', 'quartiers'];
/** Nombre d'images converties par mode (bestPixelize). */
const modes: Record<string, number> = {};
const IMAGE = /\.(webp|png)$/i;

/** Une image WebP sans perte commence par RIFF….WEBPVP8L. */
const isLossless = (path: string): boolean => {
  const head = readFileSync(path).subarray(0, 16).toString('latin1');
  return head.startsWith('RIFF') && head.slice(8, 16) === 'WEBPVP8L';
};

async function decode(path: string): Promise<Rgba> {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
}

const encode = (img: Rgba, path: string) =>
  sharp(Buffer.from(img.data), { raw: { width: img.width, height: img.height, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(path);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : IMAGE.test(name) ? [path] : [];
  });
}

/** La fiche de la planche d'une image d'animations/, ou null. */
function sheetOf(path: string): SheetEntry | null {
  const json = join(dirname(path), 'animations.json');
  if (!existsSync(json)) return null;
  const sheets = (JSON.parse(readFileSync(json, 'utf8')) as AnimationsFile).sheets;
  return Object.values(sheets).find((s) => s.file === basename(path)) ?? null;
}

async function convert(path: string, keep: Set<string>): Promise<[number, number] | null> {
  const rel = relative(ROOT, path);
  if (keep.has(rel) || basename(path).startsWith('stage')) return null;
  if (/\.webp$/i.test(path) && isLossless(path)) return null;
  const before = statSync(path).size;
  const img = await decode(path);
  let out = img;
  if (!/\.png$/i.test(path)) {
    const sheet = rel.startsWith('animations') ? sheetOf(path) : null;
    // une lueur ou un effet vit de sa transparence en dégradé : laissé tel quel
    if (softShare(img) > SOFT_LIMIT) return skip(rel, 'effet en transparence douce');
    if (sheet?.family === 'pixel8' && !sheetGrid(img, sheet.frameWidth, sheet.frameHeight).regular)
      return skip(rel, 'planche 8 bits sans gros pixels réguliers, à régénérer');
    if (sheet?.family === 'pixel8')
      out = pixelizeSheet(img, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
        zoom: sheet.hauteurDebout === ANIM_NORM.standing ? PIXEL8_NORM.standing / ANIM_NORM.standing : 1,
      }).image;
    else {
      const best = bestPixelize(img);
      if (!best) return skip(rel, 'la conversion se verrait (détails fins), gardée telle quelle');
      out = best.image;
      modes[best.mode] = (modes[best.mode] ?? 0) + 1;
    }
  }
  const target = path.replace(/\.png$/i, '.webp');
  await encode(out, target + '.tmp');
  if (target !== path) {
    unlinkSync(path);
    renameInSheets(path, basename(target));
  }
  writeFileSync(target, readFileSync(target + '.tmp'));
  unlinkSync(target + '.tmp');
  return [before, statSync(target).size];
}

const skipped: string[] = [];
function skip(rel: string, why: string): null {
  skipped.push(`${rel} (${why})`);
  return null;
}

/** Une image PNG devenue WebP : sa fiche (le .json de son dossier) cite le nouveau nom. */
function renameInSheets(path: string, name: string): void {
  const dir = dirname(path);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const json = join(dir, file);
    const text = readFileSync(json, 'utf8');
    const next = text.split(`"${basename(path)}"`).join(`"${name}"`);
    if (next !== text) writeFileSync(json, next);
  }
}

async function main(): Promise<void> {
  const keepFile = join(ROOT, 'a-retravailler.json');
  const keep = new Set<string>(existsSync(keepFile) ? JSON.parse(readFileSync(keepFile, 'utf8')) : []);
  const args = process.argv.slice(2);
  const files = (args.length ? args : FOLDERS).flatMap((f) => walk(join(ROOT, f)));
  let before = 0;
  let after = 0;
  let done = 0;
  for (const path of files) {
    const sizes = await convert(path, keep);
    if (!sizes) continue;
    before += sizes[0];
    after += sizes[1];
    done++;
    if (done % 50 === 0) console.log(`${done} images…`);
  }
  const mo = (n: number) => (n / 1024 / 1024).toFixed(1);
  console.log(`${done} image(s) converties : ${mo(before)} Mo → ${mo(after)} Mo`);
  console.log(
    `Modes : ${Object.entries(modes)
      .map(([m, n]) => `${n} « ${m} »`)
      .join(', ')}`,
  );
  if (skipped.length)
    console.log(`${skipped.length} image(s) laissée(s) telle(s) quelle(s) :\n  ${skipped.join('\n  ')}`);
  if (keep.size) console.log(`À retravailler à la main (gardées telles quelles) : ${[...keep].join(', ')}`);
}

await main();
