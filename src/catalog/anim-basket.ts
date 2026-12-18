/* Panier de génération : plusieurs planches d'un même héros demandées en UNE image à l'IA, pour éviter
   les allers-retours. Le prompt combiné numérote les lignes de toute l'image, bloc par bloc ; à l'import,
   l'image est découpée comme une seule grande planche, puis chaque bloc est rangé dans sa planche. Pas de
   limite de lignes ici : la jauge de l'atelier retient ce que l'IA a déjà réussi ou raté. */
import { PIXEL8_STYLE } from './anim-pixel8';
import { LAYOUT, RULES, SHEET_BACKGROUND, rowText, sheetEffectsText } from './anim-sheets';
import type { SheetAnimation, SheetSpec } from './anim-types';
import { VIEW_TEXT } from './anim-views';
import { ART_DIRECTION } from './prompts';
import type { Character } from './types';

/** Séparateur entre l'identifiant de la planche et celui de l'animation, dans la planche combinée. */
const SEP = '::';

/** Seules les planches du personnage lui-même vont au panier (pas les effets seuls ni l'animal). */
export const basketable = (sheet: SheetSpec): boolean =>
  !sheet.vehicle && (!sheet.subject || sheet.subject === 'personnage');

export const sheetImages = (sheet: SheetSpec): number => sheet.rows.flat().reduce((n, s) => n + s.frames, 0);

export const basketImages = (sheets: readonly SheetSpec[]): number =>
  sheets.reduce((n, s) => n + sheetImages(s), 0);

export const basketRows = (sheets: readonly SheetSpec[]): number =>
  sheets.reduce((n, s) => n + s.rows.length, 0);

/** La planche combinée, vue comme une seule grande planche (animations préfixées par leur planche). */
export function combinedSpec(sheets: readonly SheetSpec[]): SheetSpec {
  const first = sheets[0]!;
  return {
    ...first,
    id: 'panier',
    label: sheets.map((s) => s.label).join(' + '),
    rows: sheets.flatMap((s) =>
      s.rows.map((row) => row.map((g) => ({ ...g, anim: `${s.id}${SEP}${g.anim}` }))),
    ),
  };
}

/**
 * Les alertes de la planche combinée qui concernent une de ses planches : celles de ses lignes (« Ligne N »,
 * numérotées dans l'image combinée) et de ses animations (« Nom »), plus les alertes générales. Sans ce tri,
 * une planche réussie serait marquée à vérifier à cause de sa voisine.
 */
export function warningsFor(
  warnings: readonly string[],
  sheets: readonly SheetSpec[],
  sheet: SheetSpec,
): string[] {
  let first = 0;
  for (const s of sheets) {
    if (s.id === sheet.id) break;
    first += s.rows.length;
  }
  const labels = new Set(sheet.rows.flat().map((g) => g.label));
  const known = new Set(sheets.flatMap((s) => s.rows.flat().map((g) => g.label)));
  return warnings.filter((w) => {
    const line = /^Ligne (\d+) /.exec(w);
    if (line) {
      const r = Number(line[1]) - 1;
      return r >= first && r < first + sheet.rows.length;
    }
    const name = /^« (.+?) »/.exec(w)?.[1];
    if (name && known.has(name)) return labels.has(name);
    return true;
  });
}

/** Les animations de la grande planche découpée, rendues à chaque planche (lignes renumérotées). */
export function splitAnimations(
  animations: readonly SheetAnimation[],
  sheets: readonly SheetSpec[],
): Map<string, { from: number; animation: SheetAnimation }[]> {
  const out = new Map<string, { from: number; animation: SheetAnimation }[]>(sheets.map((s) => [s.id, []]));
  for (const a of animations) {
    const cut = a.name.indexOf(SEP);
    const list = out.get(a.name.slice(0, cut));
    if (cut < 0 || !list) continue;
    list.push({ from: a.row, animation: { ...a, name: a.name.slice(cut + SEP.length), row: list.length } });
  }
  return out;
}

const isPixel8 = (sheet: SheetSpec): boolean => sheet.family === 'pixel8';

/** Ce qu'un bloc ajoute à son en-tête : son look quand le panier mélange 8 bits et 32 bits, ses effets permis. */
function blockExtras(sheets: readonly SheetSpec[], sheet: SheetSpec): string {
  const mixed = sheets.some(isPixel8) && !sheets.every(isPixel8);
  const look = mixed ? (isPixel8(sheet) ? ' Look 8 bits.' : ' Look détaillé de l’image de référence.') : '';
  return look + sheetEffectsText(sheet);
}

/** Style du panier : celui du 8 bits si toutes ses planches le sont, les deux si le panier les mélange. */
function basketStyle(sheets: readonly SheetSpec[]): string {
  const detailed = `${ART_DIRECTION}. Strictement le même style graphique, les mêmes proportions et le même niveau de détail que l'image de référence`;
  if (sheets.every(isPixel8)) return `Style : sprites de jeu vidéo en ${PIXEL8_STYLE}.`;
  if (!sheets.some(isPixel8)) return `Style : sprites de jeu vidéo en ${detailed}.`;
  return `Style : les blocs « Look 8 bits » en ${PIXEL8_STYLE} ; les autres en ${detailed}.`;
}

export function buildBasketPrompt(char: Character, sheets: readonly SheetSpec[]): string {
  const total = basketRows(sheets);
  let line = 0;
  const blocks = sheets.map((sheet, k) => {
    const rows = sheet.rows.map((row, i) => rowText(row, line + i, sheet.rows[i - 1]));
    const first = line + 1;
    line += sheet.rows.length;
    const range = first === line ? `ligne ${first}` : `lignes ${first} à ${line}`;
    return [
      `Bloc ${k + 1} (${range}) — « ${sheet.label} » — point de vue : ${VIEW_TEXT[sheet.view]}.${blockExtras(sheets, sheet)}`,
      ...rows,
    ].join('\n');
  });
  return [
    `À partir de l'image de référence jointe du personnage « ${char.name} » (garde exactement le même visage, la même coiffure, la même corpulence, les mêmes vêtements, les mêmes accessoires et les mêmes couleurs), ` +
      `génère UNE SEULE grande planche d'animation (sprite sheet) de ce personnage, qui regroupe ${sheets.length} planches l'une sous l'autre, dans l'ordre des blocs ci-dessous.` +
      (char.style.gear ? ` Accessoire : ${char.style.gear.hold}.` : ''),
    LAYOUT(total),
    ...blocks,
    RULES,
    'Chaque bloc garde son point de vue ; le personnage a exactement la même taille dans tous les blocs. AUCUN texte, titre, étiquette, numéro, cadre ni quadrillage. ' +
      (sheets.some((s) => s.effects)
        ? 'Aucun effet spécial, sauf ceux qu’un bloc permet expressément.'
        : 'Aucun effet spécial (ni flammes, ni éclairs, ni énergie, ni traînées de mouvement, ni ombre au sol).'),
    basketStyle(sheets),
    SHEET_BACKGROUND,
    `Fichier PNG ${total > 4 ? 'en format portrait (par exemple 1024×1792)' : 'en format paysage 16:9 (par exemple 1792×1024)'}, assez grand pour que chaque image soit détaillée.`,
  ].join('\n');
}
