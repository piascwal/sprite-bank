/* Monde des multimon (monde-multimon/<id>/element.json) : tout ce qui entoure les créatures dans les jeux
   (le dresseur, les gardiens de zone, les badges, l'œuf de rencontre, le coffre du niveau bonus). Chaque
   élément a une ou plusieurs variantes (poses, états) ; la 1re reçoit le prompt complet, les suivantes un
   prompt court, avec l'image de la 1re jointe. Même style que les multimon. */
import { MULTIMON_ART } from './multimons';
import { BACKGROUND, FORMAT } from './prompts';

/** Une variante : son nom, ce qui change par rapport à la 1re, et son image une fois générée. */
export interface ElementVariant {
  name: string;
  /** Absent pour la 1re variante (décrite par l'élément lui-même). */
  change?: string;
  file?: string;
}

/** Fiche d'un élément (monde-multimon/<id>/element.json). */
export interface MondeElement {
  id: string;
  name: string;
  category: 'personnage' | 'insigne' | 'objet';
  /** Où les jeux s'en servent (pour celui qui génère les images). */
  use: string;
  /** Première phrase du prompt : ce qu'on crée. */
  subject: string;
  /** Apparence de la 1re variante. */
  look: string;
  /** Cadrage de la 1re variante. */
  framing: string;
  variants: ElementVariant[];
}

const KIND =
  'Entièrement original (ne ressemble à aucun personnage ou objet existant de jeu, de dessin animé ou de film), sympathique et jamais effrayant pour un enfant de 7 ans.';

const ONLY =
  'Uniquement le sujet : aucune aura, particule, objet flottant ni décor. Effets portés par le sujet à bords nets, sans halo flou.';

/** Nom de fichier conseillé pour une variante : 1.webp, 2.webp… */
export const variantFileName = (index: number, ext = 'webp') => `${index + 1}.${ext}`;

export function buildElementPrompt(element: MondeElement, index: number): string {
  const variant = element.variants[index];
  if (!variant) throw new Error(`${element.id} : pas de variante n° ${index + 1}`);
  if (index === 0)
    return [
      element.subject,
      `Style : ${MULTIMON_ART}. ${KIND}`,
      `Apparence : ${element.look}.`,
      `Cadrage : ${element.framing}.`,
      ONLY,
      BACKGROUND,
      FORMAT,
    ].join('\n');
  return [
    `Reprends exactement le sujet de l'image jointe (« ${element.name} », ${element.variants[0]!.name.toLowerCase()}) : ${variant.change}.`,
    'Même sujet, mêmes couleurs, même style, même fond magenta uni #FF00FF, même format carré, même cadrage. Pas d’aura, de particules ni de décor.',
  ].join('\n');
}
