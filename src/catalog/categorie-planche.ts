/* Planche de toute une catégorie commune (terrain, décor, effets, tours, camps…) : plusieurs éléments et
   toutes leurs versions sur UNE image, une ligne par élément et une case par version. Au-delà de
   MAX_LIGNES éléments, la catégorie est répartie sur plusieurs planches pour garder des cases lisibles.
   Les quartiers des personnages ont leur propre planche (quartier-planche.ts). */
import { ART_DIRECTION, BACKGROUND } from './prompts';
import { buildQuarterSheetPrompt, estParDefaut, quarterLayout, quarterMembers } from './quartier-planche';
import type { QuartierCategory, QuartierElement } from './quartiers';

/** Au-delà, les cases deviennent trop petites : la catégorie passe sur une planche de plus. */
export const MAX_LIGNES = 6;

const ISO =
  'vue isométrique classique 2:1 (caméra en plongée à environ 30°, axes du sol en diagonale, chaque sujet vu depuis son angle avant)';

const THEME =
  "Univers d'aujourd'hui, coloré, décalé et plein d'humour (jamais médiéval, jamais militaire, aucune arme à feu), dense et détaillé comme la carte d'un jeu de bataille en arène vu de dessus, lisible de loin sur un petit écran.";

const NOMS: Record<QuartierCategory, string> = {
  batiment: 'bâtiments',
  tour: "tours d'avenue",
  recrue: 'recrues',
  neutre: 'camps, coffres et objectifs neutres',
  terrain: 'éléments de terrain',
  decor: 'objets de décor',
  effet: 'effets visuels (chaque ligne est une animation, de gauche à droite)',
  objet: "objets d'équipement (icônes d'inventaire)",
  attaque: "effets d'attaques et de capacités des héros",
};

const CADRAGE: Record<QuartierCategory, string> = {
  batiment: 'le bâtiment posé sur sa dalle en losange, centré, sa pointe basse près du bas de la case',
  tour: 'la tour posée sur sa dalle en losange, centrée, sa pointe basse près du bas de la case',
  recrue: 'le personnage entier, centré, les pieds près du bas de la case',
  neutre: 'le sujet centré, sa base près du bas de la case',
  terrain: "l'élément centré dans sa case, à la même échelle d'une case à l'autre",
  decor:
    "l'objet centré, sa base près du bas de la case, à l'échelle du monde (un banc est petit, un arbre est grand)",
  effet: "l'effet centré dans sa case, au même endroit d'une image à l'autre pour qu'il s'enchaîne bien",
  objet: "l'objet centré dans sa case, à la même taille d'une case à l'autre",
  attaque: "l'effet centré dans sa case, au même endroit d'une image à l'autre",
};

const isQuarter = (members: readonly QuartierElement[]) =>
  Boolean(members[0] && (members[0].hero || estParDefaut(members[0])));

/** Les planches d'un groupe : le quartier d'un personnage tient sur une planche, une catégorie sur plusieurs. */
export function groupSheets(elements: readonly QuartierElement[]): QuartierElement[][] {
  if (elements.some((e) => e.hero || estParDefaut(e))) return [quarterMembers(elements)];
  // les animations et les textures de sol ont leur propre planche
  const members = elements.filter((e) => !e.rows?.length && !e.texture);
  const count = Math.ceil(members.length / MAX_LIGNES);
  const size = Math.ceil(members.length / Math.max(1, count));
  return Array.from({ length: count }, (_, k) => members.slice(k * size, (k + 1) * size));
}

/** La grille : une ligne par élément, autant de colonnes que l'élément qui a le plus de versions. */
export const groupLayout = (members: readonly QuartierElement[]) => quarterLayout(members);

function row(e: QuartierElement, index: number, cols: number): string {
  const cells = e.variants
    .map((v, i) =>
      i === 0 ? `case 1 = ${v.name} (${e.look})` : `case ${i + 1} = ${v.name} (${v.change ?? ''})`,
    )
    .join(' ; ');
  const empty = e.variants.length < cols ? ' Les cases de droite restent vides.' : '';
  return `- Ligne ${index + 1} : ${e.name}. ${cells}.${empty}`;
}

function categoryPrompt(members: readonly QuartierElement[]): string {
  const { cols, rows } = groupLayout(members);
  const category = members[0]?.category ?? 'decor';
  return [
    `Crée ${members.length} ${NOMS[category]} pour un jeu de stratégie isométrique, sur UNE SEULE image : une planche en grille invisible de ${cols} colonnes sur ${rows} lignes. UNE LIGNE PAR ÉLÉMENT, et dans chaque ligne ses versions de gauche à droite.`,
    `Style : ${ART_DIRECTION}, en ${ISO}. ${THEME}`,
    'Tous les éléments vont sur la même carte : même palette, même lumière venant du haut à gauche, même échelle.',
    'Les éléments, ligne par ligne :',
    ...members.map((e, i) => row(e, i, cols)),
    `Cadrage dans chaque case : ${CADRAGE[category]}. Une large marge de fond autour de chaque sujet : rien ne déborde d'une case à l'autre.`,
    'Aucun personnage (sauf si la ligne en demande un), aucun cadre, aucun trait de séparation, aucun numéro, aucun texte lisible ni logo de marque réelle.',
    BACKGROUND,
    rows > cols ? 'Format portrait 1024×1536.' : 'Format paysage 1536×1024.',
  ].join('\n');
}

/** Le prompt de la planche d'un groupe : celle d'un quartier, ou celle d'une catégorie commune. */
export const buildGroupSheetPrompt = (members: readonly QuartierElement[]): string =>
  isQuarter(members) ? buildQuarterSheetPrompt(members) : categoryPrompt(members);

/** Le nom de la planche dans l'atelier. */
export const groupSheetLabel = (members: readonly QuartierElement[]): string =>
  isQuarter(members)
    ? `Planche du quartier : les ${members.length} bâtiments`
    : `Planche de la catégorie : ${members.length} éléments`;
