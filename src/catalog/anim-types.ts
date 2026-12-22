/* Planches d'animation d'un personnage : une image générée d'un coup par l'IA, avec au plus 3 lignes
   d'images (deux mouvements peuvent partager une ligne). L'atelier découpe la planche importée et la
   range en grille régulière, une ligne par animation (voir assets/sheet-slicer.ts).
   Aucune règle de jeu ici : seulement ce qu'il faut dessiner, et comment le rejouer. */

/** Point de vue de la caméra : le jeu de combat est de côté, les autres servent à d'autres genres de jeux. */
export type SheetView = 'cote' | 'iso' | 'dessus' | 'rpg' | 'zelda';

/** Famille d'une planche (pour ranger l'atelier et pour qu'un jeu demande « toutes les planches de vie »). */
export type SheetFamily = 'combat' | 'combo' | 'style' | 'vue' | 'vie' | 'vehicule' | 'pixel8' | 'pixel16';

/** 1 = essentiel (repos, marche, coups de base), 2 = utile, 3 = bonus. */
export type SheetPriority = 1 | 2 | 3;

/** Ce que montre la planche : le personnage (cas général), un effet seul, ou son animal de compagnie. */
export type SheetSubject = 'personnage' | 'effet' | 'animal';

/**
 * Un mouvement (ou un morceau de mouvement) sur une ligne de la planche. Un mouvement trop long pour une
 * ligne continue sur la suivante : même `anim`, et la description de la suite.
 */
export interface SheetSegment {
  /** Identifiant de l'animation dans la fiche (repos, marche, rafale…). */
  anim: string;
  /** Nom affiché, et rappelé dans le prompt. */
  label: string;
  frames: number;
  /** Images par seconde conseillées. */
  fps: number;
  /** L'animation tourne en boucle (repos, marche…) : sa dernière image s'enchaîne sur la première. */
  loop?: boolean;
  /** Ce que fait le personnage, étape par étape, pour le prompt. */
  desc: string;
}

export interface SheetSpec {
  id: string;
  label: string;
  family: SheetFamily;
  view: SheetView;
  priority: SheetPriority;
  /** De 1 à 3 lignes, chacune avec 1 ou 2 mouvements. */
  rows: SheetSegment[][];
  subject?: SheetSubject;
  /** Effets autorisés sur cette planche (sinon : aucun effet, le personnage seul). */
  effects?: string;
  /** À quoi sert la planche, pour celui qui génère (affiché dans l'atelier). */
  use: string;
  /**
   * Le véhicule (voiture, vélo, cheval…) est dessiné avec le personnage : case deux fois plus large
   * (norme.vehicule), et l'échelle vient de l'image la plus haute, `tallest` fois la taille debout.
   */
  vehicle?: { tallest: number };
}

/** Une animation telle que la décrit la fiche, après découpe : une ligne de la grille par animation. */
export interface SheetAnimation {
  name: string;
  label: string;
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

/** Une planche importée, dans animations/<perso>/animations.json. */
export interface SheetEntry {
  file: string;
  label: string;
  family: SheetFamily;
  view: SheetView;
  /** Côté vers lequel regarde le personnage (de côté : droite ; autres vues : une ligne par direction). */
  regard: string;
  /** Taille d'une case : la même pour toutes les planches (animations/norme.json). */
  frameWidth: number;
  frameHeight: number;
  /** Ligne de sol, en pixels depuis le haut de la case : les pieds du personnage au sol s'y posent. */
  sol: number;
  /** Hauteur du personnage debout, en pixels : la même sur toutes les planches. */
  hauteurDebout: number;
  animations: SheetAnimation[];
  /** Style de combat du personnage au moment de la génération (planches de ses coups spéciaux). */
  style?: string;
  /** Le prompt qui a donné cette planche (copié depuis l'atelier juste avant l'import). */
  prompt?: string;
  updated: number;
}

/** Fichier animations/<perso>/animations.json. */
export interface AnimationsFile {
  id: string;
  sheets: Record<string, SheetEntry>;
}

/** Raccourci d'écriture d'un mouvement. */
export const seg = (
  anim: string,
  label: string,
  frames: number,
  fps: number,
  desc: string,
  loop = false,
): SheetSegment => ({ anim, label, frames, fps, desc, ...(loop ? { loop } : {}) });

/** Les animations d'une planche, dans l'ordre : les morceaux d'un même mouvement sont réunis. */
export function sheetAnimations(sheet: SheetSpec): SheetAnimation[] {
  const out: SheetAnimation[] = [];
  for (const segment of sheet.rows.flat()) {
    const known = out.find((a) => a.name === segment.anim);
    if (known) known.frames += segment.frames;
    else
      out.push({
        name: segment.anim,
        label: segment.label,
        row: out.length,
        frames: segment.frames,
        fps: segment.fps,
        loop: segment.loop ?? false,
      });
  }
  return out;
}

/** Nombre d'images attendu sur chaque ligne de la planche générée, mouvement par mouvement. */
export const rowFrames = (sheet: SheetSpec): number[][] => sheet.rows.map((row) => row.map((s) => s.frames));

/** Séparateur entre l'identifiant de la planche et celui de l'animation, dans la planche combinée du panier. */
export const BASKET_SEP = '::';
