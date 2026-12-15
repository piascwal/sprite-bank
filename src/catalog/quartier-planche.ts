/* Planche du quartier entier : tous les bâtiments d'un personnage et toutes leurs évolutions sur UNE
   image, une ligne par bâtiment et une colonne par niveau. C'est la génération la plus économe (une seule
   image pour tout un quartier), au prix d'images plus petites que la planche d'un seul bâtiment. */
import { ART_DIRECTION, BACKGROUND } from './prompts';
import type { QuartierElement } from './quartiers';

const ISO =
  'vue isométrique classique 2:1 (caméra en plongée à environ 30°, axes du sol en diagonale, chaque bâtiment vu depuis son angle avant)';

const THEME =
  "Univers d'aujourd'hui, coloré, décalé et plein d'humour (jamais médiéval, jamais militaire, aucune arme à feu), lisible de loin sur un petit écran.";

/** Les éléments d'un quartier qui vont sur sa planche : ses bâtiments (pas les recrues). */
export const quarterMembers = (elements: readonly QuartierElement[]): QuartierElement[] =>
  elements.filter((e) => (e.hero || estParDefaut(e)) && e.category === 'batiment' && !e.rows?.length);

/** Éléments par défaut, communs à tous les héros (« defaut-… ») : ils forment un quartier à eux. */
export const estParDefaut = (e: Pick<QuartierElement, 'id'>): boolean => e.id.startsWith('defaut-');

/** La grille : une ligne par bâtiment, autant de colonnes que le bâtiment qui a le plus de versions. */
export function quarterLayout(members: readonly QuartierElement[]): { cols: number; rows: number } {
  return { cols: Math.max(1, ...members.map((e) => e.variants.length)), rows: members.length };
}

/** La case de la planche où se trouve la variante `index` du bâtiment `row`. */
export const quarterCell = (members: readonly QuartierElement[], row: number, index: number): number =>
  row * quarterLayout(members).cols + index;

/** Taille de la dalle demandée par la fiche (« la dalle occupe environ 70 % de la largeur »). */
function slab(e: QuartierElement): string {
  const match = /dalle occupe environ (\d+) %/.exec(e.framing);
  return match ? ` (dalle à environ ${match[1]} % de la largeur de sa case)` : '';
}

/** Le bâtiment qui a le plus de versions : ses évolutions décrivent les colonnes. */
function reference(members: readonly QuartierElement[]): QuartierElement {
  return members.reduce((a, b) => (b.variants.length > a.variants.length ? b : a));
}

function columns(members: readonly QuartierElement[]): string[] {
  const ref = reference(members);
  return ref.variants.map((v, i) =>
    i === 0
      ? `- Colonne 1 (${v.name}) : le bâtiment tel que décrit.`
      : `- Colonne ${i + 1} (${v.name}) : ${(v.change ?? '').replace(/^le même bâtiment au [^:]+: /, '')}.`,
  );
}

function row(e: QuartierElement, index: number, cols: number): string {
  const n = e.variants.length;
  const own =
    n < cols
      ? ` Seulement ${n} versions (${e.variants.map((v) => v.name).join(', ')}) : les cases de droite restent vides.`
      : '';
  const ages = e.variants.slice(1).some((v) => !v.name.startsWith('Niveau'))
    ? ` Ses évolutions : ${e.variants
        .slice(1)
        .map((v) => `${v.name} = ${v.change ?? ''}`)
        .join(' ; ')}.`
    : '';
  return `- Ligne ${index + 1} : ${e.name}${slab(e)} : ${e.look}.${own}${ages}`;
}

/** Le prompt de la planche du quartier entier. */
export function buildQuarterSheetPrompt(members: readonly QuartierElement[]): string {
  const { cols, rows } = quarterLayout(members);
  const hero = members[0]?.hero;
  const quartier = hero
    ? `du quartier de ${hero.toUpperCase()}`
    : 'par défaut, communs à toutes les équipes,';
  return [
    `Crée tous les bâtiments ${quartier} pour un jeu de stratégie isométrique, sur UNE SEULE image : une planche en grille invisible de ${cols} colonnes sur ${rows} lignes. UNE LIGNE PAR BÂTIMENT, et dans chaque ligne le MÊME bâtiment qui évolue de gauche à droite.`,
    `Style : ${ART_DIRECTION}, en ${ISO}. ${THEME}`,
    "Tous les bâtiments appartiennent au même quartier (mêmes matériaux, même palette, même humour), mais chacun a une silhouette bien à lui : on doit les reconnaître d'un coup d'œil.",
    'Évolution, colonne par colonne (pour chaque bâtiment, sur la MÊME dalle et au même angle) :',
    ...columns(members),
    'Les bâtiments, ligne par ligne :',
    ...members.map((e, i) => row(e, i, cols)),
    "Cadrage dans chaque case : un seul bâtiment, posé sur une dalle isométrique en losange (2 fois plus large que haute), centrée dans sa case, sa pointe basse près du bas de la case ; on voit les deux façades avant. Une large marge de fond autour de chaque bâtiment : rien ne déborde d'une case à l'autre. Dans une même ligne, même dalle, même échelle et même position au sol dans toutes les cases.",
    'Uniquement les bâtiments sur leur dalle : aucun personnage, aucune route, aucun terrain autour, aucun cadre, aucun trait de séparation, aucun numéro, aucun texte lisible ni logo de marque réelle.',
    BACKGROUND,
    rows > cols ? 'Format portrait 1024×1536.' : 'Format paysage 1536×1024.',
  ].join('\n');
}
