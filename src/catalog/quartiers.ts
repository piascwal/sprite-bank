/* Quartiers isométriques (quartiers/<id>/element.json) : les bâtiments du quartier propre à chaque
   personnage, et ce qui est commun à toutes les cartes isométriques (tours d'avenue, terrain, camps,
   coffres, effets). Chaque élément a une ou plusieurs variantes (âges, états, images d'un effet). On les
   génère de préférence toutes ensemble sur UNE planche (buildQuartierSheetPrompt), que l'atelier découpe ;
   sinon une par une : la 1re reçoit le prompt complet, les suivantes un prompt court, avec la 1re jointe.
   Même direction artistique que les personnages, vue isométrique comme leurs planches « iso_* ». */
import { ART_DIRECTION, BACKGROUND, FORMAT } from './prompts';
import { buildTexturePrompt, buildTextureSheetPrompt } from './textures-sol';

/** Une variante : son nom, ce qui change par rapport à la 1re, et son image une fois générée. */
export interface QuartierVariant {
  name: string;
  /** Absent pour la 1re variante (décrite par l'élément lui-même). */
  change?: string;
  file?: string;
}

export const QUARTIER_CATEGORIES = [
  'batiment',
  'tour',
  'recrue',
  'neutre',
  'terrain',
  'decor',
  'effet',
  'objet',
  'attaque',
] as const;
export type QuartierCategory = (typeof QUARTIER_CATEGORIES)[number];

/** Fiche d'un élément (quartiers/<id>/element.json). */
export interface QuartierElement {
  id: string;
  name: string;
  category: QuartierCategory;
  /** Personnage dont c'est le quartier (characters/<id>) ; absent pour un élément commun. */
  hero?: string;
  /** Où les jeux s'en servent (pour celui qui génère les images). */
  use: string;
  /** Première phrase du prompt : ce qu'on crée. */
  subject: string;
  /** Apparence de la 1re variante. */
  look: string;
  /** Cadrage de la 1re variante. */
  framing: string;
  variants: QuartierVariant[];
  /**
   * Planche d'animation : une ligne par mouvement, une case par image. Les variantes sont alors les images,
   * dans l'ordre de lecture (toutes celles de la 1re ligne, puis de la 2e…).
   */
  rows?: QuartierRow[];
  /** Texture de sol vue de dessus, raccordable, en style peint (pas de pixel art) : voir textures-sol.ts. */
  texture?: boolean;
}

/** Un mouvement d'une planche d'animation : son nom, son nombre d'images, sa cadence et ce qu'on y voit. */
export interface QuartierRow {
  name: string;
  frames: number;
  fps: number;
  action: string;
}

const ISO =
  'vue isométrique classique 2:1 (caméra en plongée à environ 30°, axes du sol en diagonale, le sujet vu depuis son angle avant, comme dans un jeu de stratégie ou de gestion isométrique)';

const THEME =
  "Univers d'aujourd'hui, coloré, décalé et plein d'humour (jamais médiéval, jamais militaire, aucune arme à feu), lisible de loin sur un petit écran.";

/** Ce qui doit rester hors de l'image, selon la catégorie. */
const ONLY: Record<QuartierCategory, string> = {
  batiment:
    'Uniquement le bâtiment sur sa dalle : aucun personnage, aucune route, aucun terrain autour, aucun texte lisible ni logo de marque réelle.',
  tour: 'Uniquement la tour sur sa dalle : aucun personnage, aucun terrain autour, aucun texte ni logo de marque réelle.',
  recrue:
    'Un seul personnage, entier, sans ombre portée ni sol, aucun texte. Effets portés à bords nets, sans halo flou.',
  neutre:
    'Uniquement le sujet : aucun décor ni terrain autour (sauf la dalle demandée), aucun texte ni logo de marque réelle.',
  terrain:
    "Uniquement l'élément de terrain demandé, à bords nets : pas d'autre élément de décor, pas de personnage, aucun texte.",
  decor:
    "Uniquement l'objet de décor demandé, à bords nets : pas de sol autour (sauf son socle s'il en a un), pas de personnage, aucun texte ni logo de marque réelle.",
  objet:
    "Uniquement l'objet, seul, sans personnage, sans socle ni sol, aucun texte ni logo de marque réelle, à bords nets.",
  effet:
    "Uniquement l'effet, sans personnage ni objet qui le lance, à bords nets (pas de halo flou ni de dégradé qui se fond dans le fond).",
  attaque:
    "Uniquement les effets de l'attaque, SANS le héros qui la lance (le jeu pose l'effet sur lui), à bords nets, sans halo flou ni dégradé qui se fond dans le fond, aucun texte, aucun chiffre, aucun logo de marque réelle. Pas de confettis.",
};

/** Nom de fichier conseillé pour une variante : 1.webp, 2.webp… */
export const quartierFileName = (index: number, ext = 'webp') => `${index + 1}.${ext}`;

export function buildQuartierPrompt(element: QuartierElement, index: number): string {
  const variant = element.variants[index];
  if (!variant) throw new Error(`${element.id} : pas de variante n° ${index + 1}`);
  if (element.texture) return buildTexturePrompt(element, index);
  if (index === 0)
    return [
      element.subject,
      `Style : ${ART_DIRECTION}, en ${ISO}. ${THEME}`,
      `Apparence : ${element.look}.`,
      `Cadrage : ${element.framing}.`,
      ONLY[element.category],
      BACKGROUND,
      FORMAT,
    ].join('\n');
  return [
    `Reprends exactement le sujet de l'image jointe (« ${element.name} », ${element.variants[0]!.name.toLowerCase()}) : ${variant.change}.`,
    'Même style pixel art, même angle isométrique, mêmes couleurs, même fond transparent (PNG), même format carré, même échelle et même position de la dalle au sol. Aucun texte.',
  ].join('\n');
}

/** Grille d'une planche : colonnes × lignes, et le format d'image à demander. */
export interface SheetLayout {
  cols: number;
  rows: number;
  format: string;
}

const PAYSAGE = 'Format paysage 1536×1024.';
const CARRE = 'Format carré 1024×1024.';

/** La grille d'une planche : une ligne par mouvement pour une animation, sinon des cases à peu près carrées. */
export function sheetLayout(element: Pick<QuartierElement, 'variants' | 'rows'>): SheetLayout {
  if (element.rows?.length)
    return {
      cols: Math.max(...element.rows.map((r) => r.frames)),
      rows: element.rows.length,
      format: PAYSAGE,
    };
  return layoutPour(element.variants.length);
}

function layoutPour(n: number): SheetLayout {
  if (n <= 2) return { cols: Math.max(1, n), rows: 1, format: n === 1 ? CARRE : PAYSAGE };
  if (n <= 4) return { cols: 2, rows: 2, format: CARRE };
  return { cols: Math.ceil(n / 2), rows: 2, format: PAYSAGE };
}

/** Une case de la planche : son numéro, son nom et ce qu'elle montre. */
function sheetCell(element: QuartierElement, index: number): string {
  const v = element.variants[index]!;
  const what = index === 0 ? element.look : `${v.change} (par rapport à la case 1)`;
  return `- Case ${index + 1} (${v.name}) : ${what}.`;
}

/** Le prompt d'une planche : toutes les variantes de l'élément sur une seule image, en grille. */
export function buildQuartierSheetPrompt(element: QuartierElement): string {
  if (element.rows?.length) return animationPrompt(element, element.rows);
  const n = element.variants.length;
  const { cols, rows, format } = sheetLayout(element);
  if (element.texture) return buildTextureSheetPrompt(element, cols, rows);
  const empty = cols * rows - n;
  return [
    `${element.subject} Génère UNE SEULE image : une planche qui montre ${n} versions de ce même sujet, rangées en grille invisible de ${cols} colonnes sur ${rows} ligne${rows > 1 ? 's' : ''}, de gauche à droite puis de haut en bas.`,
    `Style : ${ART_DIRECTION}, en ${ISO}. ${THEME}`,
    ...element.variants.map((_, i) => sheetCell(element, i)),
    empty ? `La dernière case reste vide (fond seul).` : '',
    `Cadrage dans chaque case : ${element.framing.replaceAll("de l'image", 'de sa case')}.`,
    "Chaque version est seule et centrée dans sa case, avec une large marge de fond tout autour : rien ne déborde d'une case à l'autre. Même angle, mêmes couleurs, même échelle et même position au sol dans toutes les cases. Aucun cadre, aucun trait de séparation, aucun numéro.",
    ONLY[element.category],
    BACKGROUND,
    format,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Ce qui doit rester constant d'une case à l'autre d'une planche d'animation. */
const CONTINUITE: Partial<Record<QuartierCategory, string>> = {
  recrue:
    "Le même personnage dans toutes les cases, à la même taille, les pieds sur la même ligne de sol dans toutes les cases d'une ligne, avec une marge de fond autour : rien ne déborde d'une case à l'autre. Aucun cadre, aucun trait de séparation, aucun numéro, aucun texte.",
  attaque:
    "Dans chaque ligne, le même effet de case en case, au même endroit et à la même échelle pour qu'il s'enchaîne bien ; chaque effet reste dans sa case, avec une marge de fond autour : rien ne déborde d'une case à l'autre. Les projectiles en vol sont dessinés allant vers la DROITE, à l'horizontale (le jeu les tourne). Chaque héros a ses couleurs et ses formes à lui, bien reconnaissables d'un héros à l'autre. Aucun cadre, aucun trait de séparation, aucun numéro, aucun texte.",
};

/** Le prompt d'une planche d'animation : une ligne par mouvement, images régulières, de gauche à droite. */
function animationPrompt(element: QuartierElement, rows: QuartierRow[]): string {
  const { cols, format } = sheetLayout(element);
  return [
    `${element.subject} Génère UNE SEULE image : une planche d'animation en grille invisible de ${cols} colonnes sur ${rows.length} lignes, une ligne par mouvement, les images d'un mouvement de gauche à droite.`,
    `Style : ${ART_DIRECTION}, en ${ISO}. ${THEME}`,
    `Apparence : ${element.look}.`,
    ...rows.map(
      (r, i) =>
        `- Ligne ${i + 1} (${r.name}, ${r.frames} images${r.frames < cols ? ', les cases de droite restent vides' : ''}) : ${r.action}.`,
    ),
    `Cadrage : ${element.framing}.`,
    CONTINUITE[element.category] ?? CONTINUITE.recrue,
    ONLY[element.category],
    BACKGROUND,
    format,
  ].join('\n');
}

/** Case de la planche d'une variante : pour une animation, la ligne de son mouvement ; recadrée sinon. */
export function quartierCell(element: QuartierElement, index: number): { cell: number; crop: boolean } {
  if (!element.rows?.length) return { cell: index, crop: true };
  const { cols } = sheetLayout(element);
  let reste = index;
  for (const [ligne, r] of element.rows.entries()) {
    if (reste < r.frames) return { cell: ligne * cols + reste, crop: false };
    reste -= r.frames;
  }
  return { cell: index, crop: false };
}
