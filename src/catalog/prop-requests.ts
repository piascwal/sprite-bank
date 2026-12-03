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
    'pistolet-bouchon',
    'pistolet à bouchons',
    16,
    'un pistolet à bouchon de liège en plastique bleu vif, jouet de fête foraine, un bouchon de liège brun enfoncé au bout du canon, une petite ficelle qui pend entre le canon et le bouchon',
  ),
  weapon(
    'arc-ventouse',
    'arc à ventouses',
    18,
    'un arc en bois clair avec une corde blanche tendue et une flèche encochée dont la pointe est une ventouse en caoutchouc rouge, empennage vert',
  ),
  weapon(
    'fleche-ventouse',
    'flèche à ventouse',
    16,
    'une flèche seule, horizontale, pointe vers la droite : tige en bois clair, ventouse en caoutchouc rouge au bout, empennage de plumes vertes',
  ),
  weapon(
    'ananas',
    'ananas',
    12,
    'un ananas bien mûr, écorce jaune-orangé quadrillée, couronne de feuilles vertes pointues, une goupille de grenade argentée plantée sur le côté',
  ),
  weapon(
    'tranche-ananas',
    'tranche d’ananas',
    8,
    "une tranche d'ananas en forme de quartier triangulaire, chair jaune brillante, bord d'écorce orange-brun",
  ),
  weapon(
    'sauce-piquante',
    'sauce piquante',
    9,
    'une bouteille de sauce piquante rouge vif, étiquette blanche avec un petit piment, un chiffon enflammé coincé dans le goulot',
  ),
  weapon(
    'taupe',
    'taupe foreuse',
    16,
    'une taupe ronde au pelage brun foncé, de profil tournée vers la droite, petit museau rose, casque de chantier jaune avec une lampe frontale, une mèche de perceuse argentée tenue devant elle',
  ),
  weapon(
    'barbecue',
    'barbecue volant',
    20,
    "un barbecue boule noir sur trois pieds, couvercle relevé, braises rougeoyantes et petites flammes, deux petites hélices sur les côtés comme s'il volait",
  ),
  weapon(
    'poele',
    'poêle',
    18,
    'une poêle à frire en fonte noire, vue de profil légèrement de dessus, long manche en bois, un reflet brillant sur le bord',
  ),
  weapon(
    'cape',
    'cape de super-héros',
    16,
    'une cape de super-héros rouge vif qui flotte au vent, attache dorée en haut, doublure jaune visible',
  ),
  weapon(
    'marteau-piqueur',
    'marteau-piqueur',
    14,
    'un marteau-piqueur de chantier jaune et noir, debout à la verticale, deux poignées en haut, burin en acier en bas, quelques éclats de cailloux',
  ),
  weapon(
    'chalumeau',
    'chalumeau',
    16,
    'un chalumeau de bricolage : petite bouteille de gaz bleue, tête métallique, flamme bleue pointue qui sort vers la droite',
  ),
  weapon(
    'parapluie',
    'parapluie',
    20,
    'un parapluie ouvert vu de profil, toile à grands quartiers rouges, jaunes, bleus et verts, manche en bois recourbé',
  ),
  weapon(
    'ballon-helium',
    'ballon d’hélium',
    12,
    "un ballon de baudruche rouge brillant gonflé à l'hélium, avec un reflet blanc, une ficelle blanche qui pend et ondule",
  ),
  weapon(
    'meteore',
    'météore',
    16,
    'un météore : une roche brune et grise cabossée, entourée de flammes oranges et jaunes, avec une traînée de feu vers le haut à gauche',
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
