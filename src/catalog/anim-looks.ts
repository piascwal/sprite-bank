/* Les trois looks d'une planche dans un prompt : 8 bits, 16 bits, ou le style détaillé de l'image de
   référence (32 bits). Le panier peut les mélanger : chaque bloc dit alors son look. */
import { PIXEL8_STYLE } from './anim-pixel8';
import { PIXEL16_STYLE } from './anim-pixel16';
import type { SheetSpec } from './anim-types';
import { ART_DIRECTION } from './prompts';

export type Look = 'pixel8' | 'pixel16' | 'detail';

export const lookOf = (sheet: SheetSpec): Look =>
  sheet.family === 'pixel8' ? 'pixel8' : sheet.family === 'pixel16' ? 'pixel16' : 'detail';

const DETAILED = `${ART_DIRECTION}. Strictement le même style graphique, les mêmes proportions et le même niveau de détail que l'image de référence`;

export const LOOK_STYLE: Record<Look, string> = {
  pixel8: PIXEL8_STYLE,
  pixel16: PIXEL16_STYLE,
  detail: DETAILED,
};

export const LOOK_NAME: Record<Look, string> = {
  pixel8: 'Look 8 bits',
  pixel16: 'Look 16 bits',
  detail: 'Look détaillé de l’image de référence',
};

/** La ligne « Style : … » d'un prompt, pour une ou plusieurs planches. */
export function styleLine(sheets: readonly SheetSpec[]): string {
  const looks = [...new Set(sheets.map(lookOf))];
  if (looks.length === 1) return `Style : sprites de jeu vidéo en ${LOOK_STYLE[looks[0]!]}.`;
  return `Style : ${looks.map((l) => `les blocs « ${LOOK_NAME[l]} » en ${LOOK_STYLE[l]}`).join(' ; ')}.`;
}
