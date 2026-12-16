/* Ce qu'un jeu demande à un héros, pour la grille des têtes : ses poses, ses planches d'animation et les
   éléments de son quartier. Même règle que scripts/copy-for-game.mjs (identifiants, familles ou catégories,
   personnages, « * »). Sans jeu choisi : ce qu'au moins un jeu demande. */
import { GAMES, gamePoses } from './needs';
import type { SpriteKey } from './sprite-poses';
import type { GameNeeds, StyleId } from './types';

/** Ce qu'il faut d'une planche ou d'un élément pour savoir si un jeu le demande. */
export interface SheetRef {
  id: string;
  family: string;
}
export interface ElementRef {
  id: string;
  category: string;
  hero?: string;
}

const games = (game?: GameNeeds): readonly GameNeeds[] => (game ? [game] : GAMES);

export function wantsSheet(sheet: SheetRef, game?: GameNeeds): boolean {
  return games(game).some((g) => {
    const list = g.animations ?? [];
    return list.includes('*') || list.includes(sheet.id) || list.includes(sheet.family);
  });
}

export function wantsElement(e: ElementRef, game?: GameNeeds): boolean {
  return games(game).some((g) => {
    const list = g.quartiers ?? [];
    return (
      list.includes('*') ||
      list.includes(e.id) ||
      list.includes(e.category) ||
      (!!e.hero && list.includes(e.hero))
    );
  });
}

/** Poses demandées à un héros de ce style, par le jeu choisi ou par tous. */
export function wantedPoses(style: StyleId, game?: GameNeeds): SpriteKey[] {
  return [...new Set(games(game).flatMap((g) => gamePoses(g, style)))];
}

/** Les jeux qui demandent quelque chose aux héros (poses, planches ou quartiers). */
export const heroGames = (): GameNeeds[] =>
  GAMES.filter((g) => g.common.length || g.styles || g.animations?.length || g.quartiers?.length);
