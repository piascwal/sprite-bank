/* Départ d'un héros : les postures de base de chaque look, générées d'après son image de garde (32 bits)
   et la même planche déjà faite pour un autre héros, qui sert seulement de modèle de rendu. */
import { buildSheetPrompt } from './anim-sheets';
import type { SheetSpec } from './anim-types';
import type { Character } from './types';

/** Les planches de base de chaque look, dans l'ordre du parcours (après l'image de garde 32 bits). */
export const START_SHEETS: readonly { id: string; label: string }[] = [
  { id: 'p8_base', label: 'Look 8 bits : repos, marche, saut' },
  { id: 'p16_base', label: 'Look 16 bits : repos, marche, saut' },
  { id: 'iso_marche', label: 'Isométrique : marche' },
];

export function buildStartPrompt(
  char: Character,
  sheet: SheetSpec,
  model: string | null,
  clothes: string,
): string {
  const intro = model
    ? `Je te joins deux images : 1) l'image de garde du personnage « ${char.name} », celui à dessiner ; 2) la même planche déjà faite pour « ${model} », qui sert UNIQUEMENT de modèle de rendu, de taille et de mise en page : ne reprends ni son visage, ni ses vêtements, ni ses couleurs.`
    : `Je te joins l'image de garde du personnage « ${char.name} », celui à dessiner.`;
  const tenue = clothes.trim() ? `\nTenue : ${clothes.trim()}.` : '';
  return `${intro}${tenue}\n\n${buildSheetPrompt(char, sheet)}`;
}
