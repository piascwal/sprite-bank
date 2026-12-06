/* Multimon : créatures compagnons qui évoluent (multimons/<id>/multimon.json). La fiche donne l'identité
   de la créature et l'apparence de chaque évolution ; ce module en tire un prompt d'image par évolution.
   Les règles de jeu (points nécessaires pour évoluer…) restent dans les jeux. */
import { BACKGROUND, FORMAT } from './prompts';

/** Une évolution : son nom et ce qui la distingue de la précédente. */
export interface MultimonStage {
  name: string;
  look: string;
  /** Image de l'évolution dans le dossier du multimon (absente tant qu'elle n'est pas générée). */
  file?: string;
}

/** Fiche d'un multimon (multimons/<id>/multimon.json). */
export interface Multimon {
  id: string;
  name: string;
  /** Type (élément) : feu, eau, plante… */
  type: string;
  typeLabel: string;
  color: string;
  accent: string;
  /** Signes distinctifs gardés à toutes les évolutions. */
  identity: string;
  stages: MultimonStage[];
}

export const MULTIMON_ART =
  'illustration 2D de créature de jeu vidéo à collectionner, style dessin animé moderne : contours nets et épais, couleurs vives et saturées, ombrage en aplats (cel-shading), petits reflets lumineux, rendu propre comme un autocollant';

const KIND =
  'Créature entièrement originale (ne ressemble à aucun personnage existant de jeu, de dessin animé ou de film). Jamais effrayante, violente ni menaçante : même ses formes les plus puissantes restent sympathiques pour un enfant de 7 ans.';

/**
 * Le personnage seul : les images servent aussi de personnages animés, qu'il faudrait sinon détourer.
 * La puissance se lit donc sur le corps et l'équipement, jamais sur ce qui l'entoure.
 */
const CHARACTER_ONLY =
  'Uniquement le personnage : aucune aura, particule, objet flottant ou en orbite, ni décor. Sa puissance se voit à son corps et à son équipement. Effets portés par le corps (flamme de la queue…) à bords nets, sans halo flou.';

/** Paliers de puissance communs à tous les multimon, du bébé à la forme ultime. */
export const TIERS = [
  'bébé',
  'bébé qui tient debout',
  'petit enfant',
  'jeune',
  'adolescent',
  'jeune adulte',
  'guerrier',
  'champion',
  'héros mythique',
  'légende',
  'titan',
  'dieu',
] as const;

/** Hauteur de la créature dans l'image (en %), du bébé (45 %) à la forme ultime (95 %). */
export function stageFraming(index: number, total: number): number {
  return Math.round(45 + (50 * index) / Math.max(1, total - 1));
}

/** Palier de puissance d'une évolution (les fiches plus courtes ou plus longues s'y répartissent). */
export function stageTier(index: number, total: number): string {
  const t = total <= 1 ? 0 : Math.round((index * (TIERS.length - 1)) / (total - 1));
  return TIERS[t]!;
}

/** Nom de fichier conseillé pour l'image d'une évolution : 01.webp, 02.webp… */
export const stageFileName = (index: number, ext = 'webp') => `${String(index + 1).padStart(2, '0')}.${ext}`;

/**
 * Prompt d'une évolution. La 1re reçoit la définition complète (style, identité, fond, format) ; les
 * suivantes, accompagnées de l'image précédente, disent seulement quoi ajouter : l'IA garde le reste, et
 * un prompt court laisse plus de place aux nouveautés qu'une description répétée.
 */
export function buildMultimonPrompt(m: Multimon, index: number): string {
  const stage = m.stages[index];
  if (!stage) throw new Error(`${m.id} : pas d'évolution n° ${index + 1}`);
  const total = m.stages.length;
  const previous = m.stages[index - 1];
  const framing = stageFraming(index, total);
  if (!previous)
    return [
      `Crée « ${stage.name} », un multimon (créature compagnon) de type ${m.typeLabel}, au tout premier stade de ses ${total} évolutions : un bébé tout mignon, proportions chibi (tête plus grosse que le corps), grands yeux brillants.`,
      `Style : ${MULTIMON_ART}. ${KIND}`,
      `Identité : ${m.identity}. Couleurs dominantes ${m.color} et ${m.accent}.`,
      `Cette forme : ${stage.look}.`,
      `Cadrage : créature entière, de trois quarts face, centrée ; elle occupe environ ${framing} % de la hauteur de l'image.`,
      CHARACTER_ONLY,
      BACKGROUND,
      FORMAT,
    ].join('\n');
  return [
    `Fais évoluer « ${previous.name} » (image jointe) en « ${stage.name} », évolution ${index + 1}/${total} (${stageTier(index, total)}), nettement plus puissante : ${stage.look}.`,
    `Même créature, même style, même fond magenta uni #FF00FF, même format carré. Elle occupe environ ${framing} % de la hauteur de l'image. Pas d'aura, de particules ni de décor : la puissance vient du personnage et de son équipement.`,
  ].join('\n');
}
