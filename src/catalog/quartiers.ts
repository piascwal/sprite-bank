/* Quartiers isométriques (quartiers/<id>/element.json) : les bâtiments du quartier propre à chaque
   personnage, et ce qui est commun à toutes les cartes isométriques (tours d'avenue, terrain, camps,
   coffres, effets). Chaque élément a une ou plusieurs variantes (âges, états, images d'un effet). On les
   génère de préférence toutes ensemble sur UNE planche (buildQuartierSheetPrompt), que l'atelier découpe ;
   sinon une par une : la 1re reçoit le prompt complet, les suivantes un prompt court, avec la 1re jointe.
   Même direction artistique que les personnages, vue isométrique comme leurs planches « iso_* ». */
import { ART_DIRECTION, BACKGROUND, FORMAT } from './prompts';

/** Une variante : son nom, ce qui change par rapport à la 1re, et son image une fois générée. */
export interface QuartierVariant {
  name: string;
  /** Absent pour la 1re variante (décrite par l'élément lui-même). */
  change?: string;
  file?: string;
}

export const QUARTIER_CATEGORIES = ['batiment', 'tour', 'recrue', 'neutre', 'terrain', 'effet'] as const;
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
}

const ISO =
  'vue isométrique classique 2:1 (caméra en plongée à environ 30°, axes du sol en diagonale, le sujet vu depuis son angle avant, comme dans un jeu de stratégie ou de gestion isométrique)';

const THEME =
  "Univers d'aujourd'hui, coloré, décalé et plein d'humour (jamais médiéval, jamais militaire, aucune arme à feu), lisible de loin sur un petit écran. Jeu familial sans AUCUNE violence : personne ne se bat, ne frappe ni ne donne de coups de pied ; on lance des confettis, des bulles, de la musique.";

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
  effet:
    "Uniquement l'effet, sans personnage ni objet qui le lance, à bords nets (pas de halo flou ni de dégradé qui se fond dans le fond).",
};

/** Nom de fichier conseillé pour une variante : 1.webp, 2.webp… */
export const quartierFileName = (index: number, ext = 'webp') => `${index + 1}.${ext}`;

export function buildQuartierPrompt(element: QuartierElement, index: number): string {
  const variant = element.variants[index];
  if (!variant) throw new Error(`${element.id} : pas de variante n° ${index + 1}`);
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
    'Même style pixel art, même angle isométrique, mêmes couleurs, même fond magenta uni #FF00FF, même format carré, même échelle et même position de la dalle au sol. Aucun texte.',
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

/** La grille d'une planche de n variantes : des cases à peu près carrées, au plus 2 lignes. */
export function sheetLayout(n: number): SheetLayout {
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
  const n = element.variants.length;
  const { cols, rows, format } = sheetLayout(n);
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
