/* Prompts du check : les gestes que deux personnages se font face à face, chacun sur sa planche d'images. Une
   planche = 4 gestes × 2 images (élan, puis contact) ; dans le contact, ce qui touche est le point le plus à
   droite de la silhouette, pour que le jeu puisse coller les deux personnages. */

const REFERENCE =
  "RÉFÉRENCE DE STYLE ET DE PERSONNAGE : l'image jointe montre « {nom} ». Garde exactement le même personnage (même visage, même coiffure ou même casque, mêmes vêtements), les mêmes proportions, les mêmes couleurs et la même taille de pixel. Il n'a rien dans les mains.";

const DISPOSITION =
  "Disposition : 2 lignes de 4 poses, dans une grille régulière. Un espace vide d'au moins une demi-largeur de personnage sépare les poses, rien ne se touche. Même taille de personnage partout, pieds alignés sur la même hauteur dans chaque ligne, sauf quand il saute. Chaque pose se reconnaît à sa silhouette seule.";

const CONTACT =
  "IMPORTANT : ces gestes se font à deux. L'autre personnage est en face, à droite, et le jeu l'ajoute lui-même : les deux doivent se toucher pile au même endroit. Dans chaque pose « contact », la main, le coude, l'épaule ou le pied qui touche est donc le point le plus à DROITE de la silhouette, à la hauteur indiquée. Jamais de planche de skate ni d'objet dans les mains.\n\nLe personnage est TOUJOURS SEUL : ne dessine jamais l'autre personnage, ni une main ou un bras qui ne soit pas à lui.";

const STYLE =
  "Style : vrai pixel art 8 bits façon vieille console : gros pixels carrés tous de la même taille, alignés sur une grille régulière, contour noir d'un pixel, 4 couleurs par zone au plus, aucun dégradé, aucun flou, aucun anticrénelage. Debout, le personnage fait environ 48 gros pixels de haut. Aucun contour blanc autour de lui.\n\nAUCUN texte, numéro, flèche, trait de vitesse, étoile, cadre, ombre ni sol.\n\nFormat : PNG à FOND TRANSPARENT (canal alpha), sans fond uni ni damier. Format paysage 1536×1024.";

const planche = (sujet: string, poses: string) =>
  `${REFERENCE}\n\nGénère UNE planche de 8 poses de ce personnage : « ${sujet} ». Vrai pixel art 8 bits, vu de côté, tourné vers la DROITE.\n\n${DISPOSITION}\n\n${poses}\n\n${CONTACT}\n\n${STYLE}`;

export const PROMPTS_CHECK: Readonly<Record<string, string>> = {
  p8_check: planche(
    'le check, gestes 1 à 4',
    `Ligne 1 :
1. POING, préparation : bien campé sur ses jambes, le poing droit ramené contre la poitrine, coude en arrière, petit sourire en coin.
2. POING, contact : bras tendu à l'horizontale vers la droite, poing fermé, à hauteur d'épaule.
3. PAUME HAUTE, préparation : bien campé, un bras levé et plié, main ouverte près de l'épaule (un personnage plus petit que l'autre : genoux pliés, bras en arrière, prêt à sauter).
4. PAUME HAUTE, contact : bras tendu vers la droite et vers le haut, main ouverte à plat, à hauteur du sommet de sa tête (un personnage plus petit : en plein saut, pieds bien décollés du sol).

Ligne 2 :
5. PAUME BASSE, préparation : buste un peu penché, bras levé en arrière, main ouverte, prêt à taper vers le bas.
6. PAUME BASSE, contact : penché en avant, bras tendu vers la droite et vers le bas, main ouverte à plat, à hauteur de hanche.
7. COUDE, préparation : bras droit plié devant lui, poing près du menton, buste tourné vers l'arrière.
8. COUDE, contact : bras droit plié à angle droit, le COUDE pointé vers la droite, à hauteur d'épaule, buste lancé en avant.`,
  ),
  p8_check_2: planche(
    'le check, gestes 5 à 8',
    `Ligne 1 :
1. ÉPAULE, préparation : genoux très pliés, bras en arrière, prêt à sauter.
2. ÉPAULE, contact : en plein saut, pieds décollés, l'ÉPAULE lancée vers la droite, bras le long du corps, visage qui rit.
3. DOS À DOS, mise en place : il est tourné vers la GAUCHE et recule d'un pas vers la droite, tête un peu tournée en arrière.
4. DOS À DOS, contact : tourné vers la GAUCHE, bien droit, bras croisés sur la poitrine, menton levé, air très fier ; son DOS, bien vertical, est le bord droit de la silhouette.

Ligne 2 :
5. PIED, préparation : en équilibre sur une jambe, l'autre genou levé, bras écartés.
6. PIED, contact : en équilibre sur une jambe, l'autre jambe tendue vers la droite, la SEMELLE en avant, à hauteur de genou.
7. POSE FINALE, élan : genoux pliés, un bras ramené contre lui, regard vers le ciel.
8. POSE FINALE : bien droit, jambes écartées, un bras tendu vers le CIEL, index pointé, l'autre poing sur la hanche, grand sourire.`,
  ),
};
