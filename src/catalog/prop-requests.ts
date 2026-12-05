/* Objets demandés par un jeu mais pas encore dans la banque : leur fiche à venir (nom, catégorie, largeur
   relative) et la description de l'image pour le prompt. Une fois l'image ajoutée dans props/, la demande
   disparaît d'elle-même de l'atelier. */

export interface PropRequest {
  id: string;
  name: string;
  category: string;
  /** largeur relative prévue (un personnage mesure environ 21 unités de haut) */
  width: number;
  /** jeux qui l'attendent (leur nom affiché) */
  games: string[];
  /** ce que montre l'image (pour le prompt) */
  desc: string;
}

const weapon = (id: string, name: string, width: number, desc: string): PropRequest => ({
  id: `arme-${id}`,
  name: `Arme : ${name}`,
  category: 'bonus',
  width,
  games: ['Boum Friends'],
  desc,
});

export const PROP_REQUESTS: PropRequest[] = [
  weapon(
    'bulle',
    'bulle de savon',
    12,
    "un flacon de bulles de savon rose avec sa tige et son anneau, une grosse bulle irisée transparente qui s'en échappe, reflets arc-en-ciel",
  ),
  weapon(
    'lasso',
    'lasso',
    14,
    'un lasso de cow-boy en corde brune enroulée, avec une grande boucle ouverte au bout',
  ),
  weapon(
    'boomerang',
    'boomerang',
    14,
    'un boomerang en bois verni en forme de V, peint de motifs jaunes et rouges',
  ),
  weapon(
    'feu-artifice',
    'feu d’artifice',
    10,
    "une fusée de feu d'artifice : tube rouge à bandes jaunes, ogive bleue, longue baguette en bois, petite mèche allumée en bas",
  ),
  weapon(
    'etincelle',
    'étincelle',
    6,
    "une étincelle de feu d'artifice : petite étoile jaune vif à quatre branches avec un halo orange",
  ),
  weapon(
    'chewing-gum',
    'chewing-gum',
    8,
    'une boule de chewing-gum rose bonbon toute collante, avec des filaments étirés et un reflet brillant',
  ),
  weapon(
    'petanque',
    'boule de pétanque',
    8,
    'une boule de pétanque en acier gris brillant, striée de deux fines rainures, un reflet blanc',
  ),
  weapon(
    'boule-disco',
    'boule disco',
    12,
    'une boule à facettes de discothèque argentée, petits miroirs carrés qui brillent, accrochée à une courte chaîne',
  ),
  weapon(
    'nuage-orage',
    'nuage d’orage',
    40,
    "un petit nuage d'orage gris foncé et menaçant, avec un éclair jaune en zigzag qui en sort par le bas",
  ),
  weapon(
    'montgolfiere',
    'montgolfière',
    30,
    'une montgolfière vue de profil : grand ballon à rayures rouges et jaunes, nacelle en osier suspendue par des cordes',
  ),
  weapon(
    'sac-de-sable',
    'sac de sable',
    9,
    'un sac de sable en toile de jute beige, ficelé en haut, bien rebondi',
  ),
  weapon(
    'enclume',
    'enclume',
    16,
    'une enclume de forgeron en acier noir, vue de profil, avec sa corne pointue à droite et un reflet gris',
  ),
  weapon(
    'voiture-telecommandee',
    'voiture téléguidée',
    14,
    "une petite voiture téléguidée jouet rouge vif, grosses roues noires, une antenne fine qui dépasse à l'arrière",
  ),
  weapon(
    'aimant',
    'aimant géant',
    14,
    "un aimant en fer à cheval rouge avec les deux pointes argentées tournées vers le bas, quelques petits traits d'attraction",
  ),
  weapon(
    'souffleur',
    'souffleur de feuilles',
    16,
    "un souffleur de feuilles de jardinier orange et noir, moteur à l'arrière, long tube gris pointé vers la droite",
  ),
  weapon(
    'skate',
    'skate',
    16,
    "une planche de skate violette vue de profil, quatre roues jaunes, petits motifs d'éclair sur le dessus",
  ),
  weapon(
    'aspirateur',
    'aspirateur à terre',
    16,
    'un aspirateur traîneau bleu sur roulettes, long tube gris et embout large pointé vers la droite',
  ),
  weapon(
    'echangeur',
    'échangeur',
    14,
    "un pistolet de science-fiction jouet à deux canons, l'un turquoise et l'autre orange, avec deux flèches courbes qui s'échangent au-dessus",
  ),
  weapon(
    'conque',
    'conque des marées',
    14,
    "un grand coquillage conque rose nacré, en spirale, avec quelques gouttes d'eau et une petite vague bleue qui en sort",
  ),
  weapon(
    'trou-noir',
    'trou noir en bocal',
    12,
    "un bocal en verre fermé par un couvercle métallique, contenant un minuscule trou noir tourbillonnant entouré d'un anneau violet lumineux",
  ),
  weapon(
    'grappin',
    'grappin',
    12,
    "un grappin d'alpiniste : crochet métallique à trois branches recourbées, anneau en haut, un bout de corde marron attaché",
  ),
];

const STYLE =
  "Style : objet de jeu vidéo 2D en pixel art 32 bits détaillé, pixels nets et bien visibles, contours sombres, ombrages en aplats et en tramages, couleurs saturées, sans flou ni dégradé lisse. Strictement le même style, la même épaisseur de contour et le même niveau de détail que les objets de l'image de référence.";
const FRAMING =
  "Cadrage : l'objet seul, entier, vu de profil, centré, orienté vers la droite, occupant environ 80 % de la largeur de l'image. L'image de référence sert UNIQUEMENT pour le style : ne recopie pas ses objets.";
const BACKGROUND =
  "Fond : aplat uni magenta pur #FF00FF sur toute l'image, sans dégradé, sans ombre portée, sans sol, sans décor, sans texte, sans cadre. Aucune teinte magenta ou rose vif sur l'objet lui-même.";

/** Le prompt complet d'un objet demandé, à coller avec l'image de référence. */
export function propRequestPrompt(r: PropRequest): string {
  return [`Dessine ${r.desc}.`, STYLE, FRAMING, BACKGROUND, 'Format carré 1024×1024.'].join('\n\n');
}

/** Objets de la banque qui servent de modèle de style dans l'image de référence. */
export const STYLE_REFERENCES = ['arme-pile', 'arme-frisbee', 'bidon'];
