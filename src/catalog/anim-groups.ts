/* Rangement des planches d'animation par type de jeu, c'est-à-dire par point de vue : un jeu de combat et
   un jeu de plateforme, tous deux vus de côté, partagent leurs planches ; un jeu d'aventure vu de dessus
   ne peut pas s'en servir. L'atelier montre ces groupes pour voir d'un coup d'œil ce qu'il manque à un
   personnage pour tel genre de jeu. Aucune priorité ici : c'est celui qui génère qui choisit. */
import type { SheetSpec } from './anim-types';

export type SheetGenre =
  | 'combat'
  | 'plateforme'
  | 'scenes'
  | 'vehicules'
  | 'pixel8'
  | 'skate8'
  | 'pixel16'
  | 'skate16'
  | 'aventure'
  | 'rpg'
  | 'dessus'
  | 'iso';

export interface GenreInfo {
  label: string;
  /** Les genres de jeux qui s'en servent. */
  hint: string;
}

/** Les groupes, dans l'ordre d'affichage : d'abord tout ce qui est vu de côté. */
export const GENRES: Record<SheetGenre, GenreInfo> = {
  combat: {
    label: 'De côté · Combat',
    hint: 'Jeu de combat, beat’em all : garde, coups, combos, coups spéciaux du style.',
  },
  plateforme: {
    label: 'De côté · Plateforme et déplacements',
    hint: 'Plateforme, action de côté : courir, sauter, grimper, nager, tomber. Servent aussi au combat.',
  },
  scenes: {
    label: 'De côté · Hors combat (émotions, vie)',
    hint: 'Scènes, dialogues, jeux d’ambiance : émotions, postures, objets, relations, célébrations.',
  },
  vehicules: {
    label: 'De côté · Véhicules',
    hint: 'Monter, conduire, descendre : le personnage mime, le jeu dessine le véhicule devant lui.',
  },
  pixel8: {
    label: 'De côté · Look 8 bits',
    hint: 'Le même personnage en 8 bits rétro, 4 images au plus par animation : base, émotions, acrobaties, eau, escalade, relations avec un autre personnage, véhicules (le skate a son groupe).',
  },
  skate8: {
    label: 'De côté · Skate 8 bits',
    hint: 'Le skate du look 8 bits : rouler, élan, grabs, flips, street, rampe, figures spéciales.',
  },
  pixel16: {
    label: 'De côté · Look 16 bits',
    hint: 'Le même personnage en pixel art fin 16 bits, mêmes planches que le 8 bits : base, émotions, mouvements, relations, véhicules (le skate a son groupe).',
  },
  skate16: {
    label: 'De côté · Skate 16 bits',
    hint: 'Le skate du look 16 bits, mêmes planches que le skate 8 bits.',
  },
  aventure: {
    label: 'Dessus incliné · Aventure (zelda-like)',
    hint: 'Action-aventure vue de haut à 45°, 4 directions : course, attaque, roulade, porter.',
  },
  rpg: {
    label: 'Dessus incliné · RPG',
    hint: 'RPG 16 bits en plongée légère, 4 directions : marche, dialogue, objets.',
  },
  dessus: {
    label: 'Vue du dessus (verticale)',
    hint: 'Vu du ciel, le jeu fait pivoter le sprite : tir, course, jeux de groupe.',
  },
  iso: {
    label: 'Isométrique',
    hint: 'Stratégie, gestion, tactique : personnage en diagonale.',
  },
};

export const GENRE_ORDER = Object.keys(GENRES) as SheetGenre[];

/** Planches hors combat vues de côté qui servent à se déplacer (plateforme) plutôt qu'à jouer une scène. */
const MOVES = new Set([
  'vie_base',
  'vie_sauts',
  'vie_course_saut_salto',
  'vie_acrobaties',
  'vie_escalade',
  'vie_chutes',
  'vie_effort',
]);

export function genreOf(sheet: SheetSpec): SheetGenre {
  switch (sheet.view) {
    case 'zelda':
      return 'aventure';
    case 'rpg':
    case 'dessus':
    case 'iso':
      return sheet.view;
    case 'cote':
      if (sheet.family === 'vehicule') return 'vehicules';
      // le skate a son propre groupe : on le cherche sans parcourir tout le look
      if (sheet.family === 'pixel8') return sheet.id.includes('_skate') ? 'skate8' : 'pixel8';
      if (sheet.family === 'pixel16') return sheet.id.includes('_skate') ? 'skate16' : 'pixel16';
      if (sheet.family !== 'vie') return 'combat';
      return MOVES.has(sheet.id) ? 'plateforme' : 'scenes';
  }
}

/** Les planches rangées par groupe, dans l'ordre d'affichage (groupes vides omis). */
export function sheetsByGenre(sheets: readonly SheetSpec[]): [SheetGenre, SheetSpec[]][] {
  return GENRE_ORDER.map(
    (g) => [g, sheets.filter((s) => genreOf(s) === g)] as [SheetGenre, SheetSpec[]],
  ).filter(([, list]) => list.length);
}

/**
 * Le même rangement en deux niveaux, pour les replis du banc d'essai : d'abord le point de vue, puis, pour
 * la vue de côté qui sert à plusieurs genres, le genre de jeu.
 */
export const VIEW_GROUPS: { label: string; genres: { genre: SheetGenre; label: string }[] }[] = [
  {
    label: 'De côté',
    genres: [
      { genre: 'combat', label: 'Combat' },
      { genre: 'plateforme', label: 'Plateforme et déplacements' },
      { genre: 'scenes', label: 'Hors combat (émotions, vie)' },
      { genre: 'vehicules', label: 'Véhicules' },
      { genre: 'pixel8', label: 'Look 8 bits' },
      { genre: 'skate8', label: 'Skate 8 bits' },
      { genre: 'pixel16', label: 'Look 16 bits' },
      { genre: 'skate16', label: 'Skate 16 bits' },
    ],
  },
  { label: 'Dessus incliné · Aventure (zelda-like)', genres: [{ genre: 'aventure', label: '' }] },
  { label: 'Dessus incliné · RPG', genres: [{ genre: 'rpg', label: '' }] },
  { label: 'Vue du dessus (verticale)', genres: [{ genre: 'dessus', label: '' }] },
  { label: 'Isométrique', genres: [{ genre: 'iso', label: '' }] },
];

/** Chemin de replis d'un genre : [vue] ou [vue, genre]. */
export function genrePath(genre: SheetGenre): string[] {
  const view = VIEW_GROUPS.find((v) => v.genres.some((g) => g.genre === genre));
  // un genre oublié ici ne doit pas casser l'affichage : il garde son propre repli
  if (!view) return [GENRES[genre].label];
  const sub = view.genres.find((g) => g.genre === genre)!.label;
  return sub ? [view.label, sub] : [view.label];
}
