/* Rangement des planches d'animation par type de jeu, c'est-à-dire par point de vue : un jeu de combat et
   un jeu de plateforme, tous deux vus de côté, partagent leurs planches ; un jeu d'aventure vu de dessus
   ne peut pas s'en servir. L'atelier montre ces groupes pour voir d'un coup d'œil ce qu'il manque à un
   personnage pour tel genre de jeu. Aucune priorité ici : c'est celui qui génère qui choisit. */
import type { SheetSpec } from './anim-types';

export type SheetGenre = 'combat' | 'plateforme' | 'scenes' | 'aventure' | 'rpg' | 'dessus' | 'iso';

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
