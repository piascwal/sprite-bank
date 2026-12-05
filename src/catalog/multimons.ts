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
 * Paliers de puissance communs à tous les multimon, du bébé à la forme ultime. Le cadrage grandit avec
 * eux : la créature prend de plus en plus de place dans l'image, ce qui se voit aussi en jeu.
 */
export const TIERS = [
  'bébé : minuscule et tout rond, proportions chibi (tête aussi grosse que le corps), immenses yeux brillants, air adorable et un peu maladroit',
  'tout petit : encore rond et mignon, un peu plus assuré, premiers signes de son élément',
  'petit : joueur et espiègle, son élément devient visible sur son corps',
  "jeune : vif et curieux, posture d'action, proportions un peu moins rondes",
  "ado : courageux, son élément l'entoure légèrement",
  'jeune adulte : silhouette plus élancée, regard déterminé, plus grand et plus fort',
  'combattant aguerri : musculature nette, armure naturelle qui apparaît',
  'champion : puissant et fier, aura de son élément bien visible',
  'forme héroïque : imposante, ornements élaborés, aura intense',
  'forme mythique : majestueuse, éléments qui flottent autour de lui',
  'forme légendaire : colossale, énergie qui déborde, posture de titan',
  'forme ultime : la plus puissante de toutes, divine et éblouissante, halo derrière la tête, aura immense — épique mais toujours bienveillante',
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
 * Prompt complet d'une évolution. Chaque prompt est descriptif (identité + palier + apparence) : il se
 * suffit à lui-même, même si le générateur oublie l'image précédente. À partir de la 2e évolution, il
 * demande en plus l'image de l'évolution précédente en référence, pour que la créature reste reconnaissable.
 */
export function buildMultimonPrompt(m: Multimon, index: number): string {
  const stage = m.stages[index];
  if (!stage) throw new Error(`${m.id} : pas d'évolution n° ${index + 1}`);
  const total = m.stages.length;
  const previous = m.stages[index - 1];
  const lines = [
    `Crée l'évolution ${index + 1} sur ${total} de « ${stage.name} », un multimon (créature compagnon) de type ${m.typeLabel}.`,
    `Style : ${MULTIMON_ART}. ${KIND}`,
    `Identité, à garder à TOUTES les évolutions : ${m.identity}. Couleurs dominantes ${m.color} et ${m.accent}.`,
    `Stade ${index + 1}/${total} — ${stageTier(index, total)}.`,
    `Cette forme : ${stage.look}.`,
  ];
  if (previous)
    lines.push(
      `Image de référence jointe : l'évolution précédente, « ${previous.name} ». Garde la même créature, reconnaissable au premier coup d'œil (couleurs, marque « × », yeux), mais nettement plus grande, plus forte et plus impressionnante. Ne recopie pas la référence à côté : une seule créature dans l'image.`,
    );
  lines.push(
    `Cadrage : créature entière, de trois quarts face, centrée, en pose fière et dynamique ; elle occupe environ ${stageFraming(index, total)} % de la hauteur de l'image.`,
    BACKGROUND,
    FORMAT,
  );
  return lines.join('\n');
}
