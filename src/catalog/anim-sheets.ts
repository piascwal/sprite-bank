/* Catalogue des planches d'animation d'un personnage et leurs prompts. Une planche = une image générée
   d'un coup par l'IA (au plus 3 lignes), avec l'image de référence du personnage (sa garde) jointe. */
import { promptEprouve } from './prompts-eprouves';
import { COMBAT_SHEETS } from './anim-combat';
import { COMBO_SHEETS } from './anim-combos';
import { LIFE_SHEETS } from './anim-life';
import { LIFE_SHEETS_2 } from './anim-life-2';
import { PIXEL8_SHEETS } from './anim-pixel8';
import { PIXEL16_SHEETS } from './anim-pixel16';
import { styleLine } from './anim-looks';
import { VEHICLE_SHEETS } from './anim-vehicules';
import { styleSheets } from './anim-style';
import type { SheetFamily, SheetSegment, SheetSpec } from './anim-types';
import { VIEW_SHEETS, VIEW_TEXT } from './anim-views';
import { BACKGROUND } from './prompts';
import type { Character } from './types';

/**
 * Fond : PNG transparent, le même que toutes les autres images (BACKGROUND). Jamais de magenta dans
 * les prompts : l'IA de Mathieu sait produire la transparence (l'import retire encore un fond magenta).
 */
export const SHEET_BACKGROUND = BACKGROUND;

/** Au plus 3 lignes par planche, au plus 2 mouvements par ligne (limite de l'IA d'images). */
export const MAX_ROWS = 3;
export const MAX_PER_ROW = 2;

export const FAMILY_LABELS: Record<SheetFamily, string> = {
  combat: 'Combat',
  combo: 'Combos',
  style: 'Coups du style',
  vue: 'Autres vues (RPG, aventure, isométrique, dessus)',
  vie: 'Hors combat',
  vehicule: 'Véhicules',
  pixel8: 'Look 8 bits',
  pixel16: 'Look 16 bits',
};

export const PRIORITY_LABELS = {
  1: 'Priorité 1 · essentiel',
  2: 'Priorité 2 · utile',
  3: 'Priorité 3 · bonus',
};

/** Toutes les planches d'un personnage, rangées par priorité puis dans l'ordre du catalogue. */
export function sheetsFor(char: Character): SheetSpec[] {
  const all = [
    ...COMBAT_SHEETS,
    ...COMBO_SHEETS,
    ...styleSheets(char.style),
    ...VIEW_SHEETS,
    ...LIFE_SHEETS,
    ...LIFE_SHEETS_2,
    ...VEHICLE_SHEETS,
    ...PIXEL8_SHEETS,
    ...PIXEL16_SHEETS,
  ];
  return all
    .map((sheet, i) => [sheet, i] as const)
    .sort(([a, i], [b, j]) => a.priority - b.priority || i - j)
    .map(([sheet]) => sheet);
}

export const sheetById = (char: Character, id: string): SheetSpec | undefined =>
  sheetsFor(char).find((s) => s.id === id);

const frames = (n: number) => `${n} image${n > 1 ? 's' : ''}`;

/** Une ligne de la planche, pour le prompt. */
export function rowText(row: SheetSegment[], index: number, previous?: SheetSegment[]): string {
  const total = row.reduce((sum, s) => sum + s.frames, 0);
  const parts = row.map((s) => {
    const continued = previous?.some((p) => p.anim === s.anim)
      ? ' (suite du mouvement de la ligne précédente)'
      : '';
    const loop = s.loop ? ', en boucle' : '';
    return `« ${s.label} »${continued}, ${frames(s.frames)}${loop} : ${s.desc}`;
  });
  const split = row.length > 1 ? ' Laisse un espace un peu plus large entre les deux mouvements.' : '';
  return `Ligne ${index + 1} — ${frames(total)} au total : ${parts.join(' ; puis ')}.${split}`;
}

function subjectIntro(char: Character, sheet: SheetSpec): string {
  if (sheet.subject === 'effet')
    return `Génère UNE planche d'animation (sprite sheet) d'effets de jeu de combat, SANS aucun personnage, dans l'esprit et la palette de couleurs du personnage « ${char.name} » de l'image de référence jointe : « ${sheet.label} ». Chaque effet va vers la DROITE.`;
  if (sheet.subject === 'animal')
    return `Je te joins l'image « Animal au repos » de l'animal de compagnie du personnage « ${char.name} » (ou une photo de l'animal) : génère UNE planche d'animation (sprite sheet) de cet animal, exactement le même (race, taille, pelage, couleurs, collier), vu de profil et tourné vers la DROITE : « ${sheet.label} ». Aucun personnage, aucun humain.`;
  return (
    `À partir de l'image de référence jointe du personnage « ${char.name} » (garde exactement le même visage, la même coiffure, la même corpulence, les mêmes vêtements, les mêmes accessoires et les mêmes couleurs), ` +
    `génère UNE planche d'animation (sprite sheet) de ce personnage : « ${sheet.label} ». ` +
    `Point de vue : ${VIEW_TEXT[sheet.view]}.` +
    (char.style.gear ? ` Accessoire : ${char.style.gear.hold}.` : '')
  );
}

export const LAYOUT = (rows: number) =>
  `Disposition : exactement ${rows} ligne${rows > 1 ? 's' : ''} horizontale${rows > 1 ? 's' : ''} d'images, séparées par une large bande de fond vide. ` +
  "Dans chaque ligne, les images se suivent de gauche à droite dans l'ordre du mouvement, régulièrement espacées, sans jamais se toucher ni se chevaucher : entre deux images, toujours un espace de fond vide d'au moins un quart de la largeur du personnage, même quand un bras ou une jambe est tendu. Si un mouvement prend beaucoup de place (coup tendu, ruée, charge), réduis un peu toutes les images plutôt que de les rapprocher. Exactement le nombre d'images demandé sur chaque ligne, ni plus ni moins.";

export const RULES =
  "Règles : le sujet est identique sur toutes les images (même taille, même échelle, mêmes couleurs, mêmes détails) ; dans une même ligne, les pieds au repos sont sur une même ligne de sol invisible, et il monte ou descend vraiment quand il saute. Chaque image est complète, rien n'est coupé. " +
  "Même échelle partout : allongé, accroupi, à l'horizontale (ramper, nager, KO) ou en l'air, sa tête et son corps gardent exactement la taille qu'ils ont debout sur les autres lignes ; seule la place occupée change. " +
  "Orientation : dans une même ligne, le sujet regarde TOUJOURS du côté indiqué, sur chaque image sans exception (aucune image retournée en miroir, même la dernière) ; un déplacement vers l'arrière se fait à reculons, toujours tourné du côté indiqué. Chaque coup de poing ou de pied part VERS L'AVANT, du côté où il regarde, jamais vers l'arrière, même quand le buste s'incline en arrière pour l'équilibre. " +
  'Les mouvements sont fluides : chaque image est une étape intermédiaire entre la précédente et la suivante ; une animation en boucle revient naturellement à sa première image.';

/** Effets permis d'une planche qui en a : écrits dans le prompt, sauf pour une planche d'effets seuls. */
export const sheetEffectsText = (sheet: SheetSpec): string =>
  sheet.effects && sheet.subject !== 'effet'
    ? ` Aucun autre effet spécial que ceux-ci : ${sheet.effects}.`
    : '';

export function buildSheetPrompt(char: Character, sheet: SheetSpec): string {
  const eprouve = promptEprouve(sheet.id, char.name);
  if (eprouve) return eprouve;
  const rows = sheet.rows.map((row, i) => rowText(row, i, sheet.rows[i - 1]));
  const effects = sheet.effects
    ? sheetEffectsText(sheet)
    : ' Aucun effet spécial (ni flammes, ni éclairs, ni énergie, ni traînées de mouvement, ni ombre au sol, ni onomatopées).';
  return [
    subjectIntro(char, sheet),
    LAYOUT(sheet.rows.length),
    ...rows,
    RULES,
    `AUCUN texte, titre, étiquette, numéro, cadre ni quadrillage.${effects}`,
    styleLine([sheet]),
    SHEET_BACKGROUND,
    'Fichier PNG, format paysage 16:9 (par exemple 1792×1024), assez grand pour que chaque image soit détaillée.',
  ].join('\n');
}
