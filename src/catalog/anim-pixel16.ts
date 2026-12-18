/* Look 16 bits : le même personnage en pixel art fin façon consoles 16 bits (pixels petits et nets, ombrages
   en aplats, plus de détails que le 8 bits). Mêmes planches que le look 8 bits (base, émotions, mouvements,
   les autres et les véhicules, skate), avec leurs propres noms : planches p16_…, animations p16_… pour qu'un
   jeu ne les confonde jamais avec le 8 bits ni le 32 bits. À l'import, elles suivent le gabarit commun
   (taille debout 192 px) et passent en vrai pixel art fin, comme le 32 bits. */
import { PIXEL8_SHEETS } from './anim-pixel8';
import type { SheetSpec } from './anim-types';
import { PIXEL_GRID } from './prompts';

/** Direction artistique du look 16 bits. */
export const PIXEL16_STYLE =
  "pixel art 16 bits façon consoles des années 90 : petits pixels nets et bien visibles, contours sombres d'un pixel, ombrages en aplats (2 ou 3 tons par couleur), palette limitée, visage lisible avec ses traits. C'est le même personnage que l'image de référence, en pixel art : mêmes couleurs, même coiffure, mêmes vêtements. " +
  `${PIXEL_GRID} ; debout, le personnage mesure environ 64 pixels de haut`;

/** Le nom 16 bits d'une planche ou d'une animation 8 bits (p8_… → p16_…). */
export const to16 = (name: string): string => name.replace(/^p8_/, 'p16_');

const to16Text = (text: string): string => text.replace(/8 bits/g, '16 bits');

export const PIXEL16_SHEETS: readonly SheetSpec[] = PIXEL8_SHEETS.map((s) => ({
  ...s,
  id: to16(s.id),
  label: to16Text(s.label),
  use: to16Text(s.use),
  ...(s.effects ? { effects: to16Text(s.effects) } : {}),
  family: 'pixel16',
  // un peu moins prioritaire que le 8 bits : listé après lui
  priority: Math.min(3, s.priority + 1) as SheetSpec['priority'],
  rows: s.rows.map((row) => row.map((g) => ({ ...g, anim: to16(g.anim), desc: to16Text(g.desc) }))),
}));
