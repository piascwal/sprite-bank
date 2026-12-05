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

/** Une lueur floue se mêle au fond magenta et laisse un liseré rose une fois le fond retiré. */
const CRISP_EFFECTS =
  'Auras, flammes, éclairs et autres effets : bords nets et opaques, sans halo flou ni lueur diffuse qui se fondrait dans le fond magenta.';

/** Rappelle à l'IA que les 12 formes doivent former une échelle très étirée. */
const POWER_SCALE =
  "Les 12 évolutions vont d'un bébé tout mignon (1) à un quasi-dieu aux pouvoirs démesurés (12) : chaque évolution doit être nettement plus puissante que la précédente, sans paliers timides.";

/**
 * Paliers de puissance communs à tous les multimon, du bébé à la forme ultime. Le cadrage grandit avec
 * eux : la créature prend de plus en plus de place dans l'image, ce qui se voit aussi en jeu.
 */
export const TIERS = [
  "bébé nouveau-né : minuscule boule toute ronde, proportions chibi extrêmes (tête plus grosse que le corps), pattes minuscules, immenses yeux brillants, joues rondes, aucune armure ni arme : l'adorable absolu",
  'bébé qui tient debout : toujours chibi et rond, un seul petit signe de son élément (une flammèche, une goutte, une feuille…), air curieux et maladroit',
  "petit enfant : le corps devient plus long que la tête, premières marques de l'élément sur le corps, posture joueuse",
  "jeune : proportions d'un jeune animal, membres plus longs, l'élément visible sur plusieurs parties du corps, posture d'élan",
  "adolescent : silhouette nettement plus grande et athlétique, premiers attributs de combat (griffes, cornes, nageoires tranchantes…), particules de l'élément autour de lui",
  "jeune adulte : silhouette élancée et puissante, regard déterminé, l'élément dessine des motifs lumineux sur tout le corps, petite aura",
  'guerrier : se tient fièrement, armure naturelle épaisse (plaques, écorce, cristal, carapace…), attributs doublés (deux queues, quatre ailes…), aura bien visible',
  "champion : carrure massive, ornements dorés, l'élément jaillit de son corps en gerbes, aura vive qui l'entoure entièrement",
  "héros mythique : très grand et majestueux, immenses ailes ou excroissances spectaculaires, l'élément tourbillonne autour de lui, yeux lumineux",
  'légende : flotte au-dessus du sol, objets de son élément en orbite autour de lui, couronne naturelle, aura immense tout autour de lui',
  "titan : colossal et surpuissant, corps parcouru d'énergie pure, plusieurs paires d'ailes ou d'appendices, tempête de son élément déchaînée autour de lui, yeux qui brillent comme des soleils",
  "dieu : divinité suprême de son élément, sublime et d'une puissance écrasante : corps en partie fait d'énergie lumineuse, halo et couronne radieux, multiples ailes déployées, anneaux de pouvoir et symboles sacrés en orbite, rayons de lumière divine, l'élément déchaîné jaillit dans toutes les directions ; il doit paraître infiniment plus puissant que toutes les formes précédentes, épique mais toujours bienveillant",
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
    `Stade ${index + 1}/${total}, ${stageTier(index, total)}.`,
    `Niveau de puissance : ${index + 1} sur ${total}. ${POWER_SCALE}`,
    `Cette forme : ${stage.look}.`,
  ];
  if (previous)
    lines.push(
      `Image de référence jointe : l'évolution précédente, « ${previous.name} ». Garde la même créature, reconnaissable au premier coup d'œil (couleurs, marque « × », yeux), mais l'écart avec elle doit sauter aux yeux, même en petite vignette : nouvelle silhouette, au moins deux attributs nouveaux et bien visibles, effets de l'élément nettement plus forts. Pas une simple variante. Ne recopie pas la référence à côté : une seule créature dans l'image.`,
    );
  lines.push(
    `Cadrage : créature entière, de trois quarts face, centrée, en pose fière et dynamique ; elle occupe environ ${stageFraming(index, total)} % de la hauteur de l'image.`,
    BACKGROUND,
    CRISP_EFFECTS,
    FORMAT,
  );
  return lines.join('\n');
}
