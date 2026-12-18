/* Prompts d'une tenue : l'image de garde dans la nouvelle tenue (d'après l'image de garde actuelle), puis
   chaque planche d'animation dans cette tenue (d'après l'image de garde de la tenue). */
import { buildSheetPrompt } from './anim-sheets';
import type { SheetSpec } from './anim-types';
import { ART_DIRECTION, BACKGROUND } from './prompts';
import type { Character } from './types';

export interface TenueText {
  nom: string;
  description: string;
  /** 'photo' : l'image de garde se fait d'après une photo de la personne (visage caché sur le sprite…). */
  reference?: 'garde' | 'photo';
}

const outfit = (t: TenueText) => `« ${t.nom} »${t.description.trim() ? ` : ${t.description.trim()}` : ''}`;

export function buildTenueGardePrompt(char: Character, tenue: TenueText): string {
  if (tenue.reference === 'photo') return photoGardePrompt(char, tenue);
  return [
    `À partir de l'image de référence jointe (l'image de garde du personnage « ${char.name} »), dessine exactement le même personnage, dans la même pose de garde, de profil tourné vers la DROITE, au même cadrage et à la même taille, mais habillé d'une nouvelle tenue : ${outfit(tenue)}.`,
    'Garde son visage, sa coiffure, sa corpulence, sa couleur de peau et ses proportions ; seuls les vêtements, les chaussures et les accessoires de tenue changent.',
    "Un seul personnage, en entier, rien n'est coupé. AUCUN texte, cadre ni décor.",
    `Style : sprite de jeu vidéo en ${ART_DIRECTION}. Strictement le même style graphique que l'image de référence.`,
    BACKGROUND,
    'Fichier PNG, format carré 1024×1024.',
  ].join('\n');
}

/** D'après une photo de la personne (1re pièce jointe), dans le style de son sprite actuel (2e pièce jointe). */
function photoGardePrompt(char: Character, tenue: TenueText): string {
  return [
    `Je te joins deux images : 1) une photo de la vraie personne qui sert de modèle au personnage « ${char.name} » ; 2) l'image de garde actuelle de ce personnage, qui donne le style graphique et la pose.`,
    `Dessine ce personnage d'après la photo (même visage, même coiffure, même corpulence, même couleur de peau), dans la même pose de garde que l'image 2, de profil tourné vers la DROITE, habillé de sa nouvelle tenue : ${outfit(tenue)}.`,
    "Un seul personnage, en entier, rien n'est coupé. AUCUN texte, cadre ni décor.",
    `Style : sprite de jeu vidéo en ${ART_DIRECTION}. Strictement le même style graphique, les mêmes proportions et la même taille que l'image 2.`,
    BACKGROUND,
    'Fichier PNG, format carré 1024×1024.',
  ].join('\n');
}

/** Le prompt de la planche, avec la tenue rappelée juste après l'intro. */
export function buildTenueSheetPrompt(char: Character, sheet: SheetSpec, tenue: TenueText): string {
  const [intro, ...rest] = buildSheetPrompt(char, sheet).split('\n');
  const line = `Tenue : il porte ${outfit(tenue)}, sur toutes les images, exactement comme sur l'image de référence jointe (son image de garde dans cette tenue).`;
  return [intro, line, ...rest].join('\n');
}
