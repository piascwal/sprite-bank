/* Prompts des planches « rampe », « vie du skateur » et « attente » : ceux qui ont donné les planches de MAR-1,
   écrits pour n'importe quel personnage. Une grille de POSES CLÉS décrites une par une, moins d'images que
   la planche n'en compte : au montage, les poses sont réparties (et répétées) sur les animations du catalogue.
   - p8_skate_rampe : ni fakie ni rock to fakie, qui restent à demander à part.
   - p8_skate_vie : pas la marche planche à la main (voir p8_marche_skate).
   - p8_attente : sa troisième ligne donne aussi les poses de p8_sommeil (sauf le réveil).
   À joindre : l'image 8 bits du personnage sur sa planche de skate. */

const REFERENCE =
  "RÉFÉRENCE DE STYLE ET DE PERSONNAGE : l'image jointe montre « {nom} ». Garde exactement le même personnage (même visage, même coiffure ou même casque, mêmes vêtements), les mêmes proportions, les mêmes couleurs et la même taille de pixel.\n\nIMPORTANT : il porte des chaussures à SEMELLE PLATE, jamais de lame de patin. Il ne tient AUCUN accessoire (ni crosse, ni sac), sauf sa planche de skate quand elle est demandée.";

const PLANCHE =
  'Partout où elle sert, la planche de skate est dessinée, toujours celle de la référence : même forme, mêmes couleurs, deux paires de roues, même longueur partout.';

const EXPRESSIONS = 'Expressions très lisibles, exagérées comme dans un dessin animé.';

const STYLE =
  "Style : vrai pixel art 8 bits façon vieille console : gros pixels carrés tous de la même taille, alignés sur une grille régulière, contour noir d'un pixel, 4 couleurs par zone au plus, aucun dégradé, aucun flou, aucun anticrénelage. Debout, le personnage fait environ 48 gros pixels de haut. Aucun contour blanc autour de lui.\n\nAUCUN texte, lettre, numéro, flèche, trait de vitesse, étoile, goutte, cadre, ombre ni sol.\n\nFormat : PNG à FOND TRANSPARENT (canal alpha), sans fond uni ni damier. Format paysage 1536×1024.";

const planche = (sujet: string, lignes: number, poses: string, regles: string) =>
  `${REFERENCE}\n\nGénère UNE planche de ${lignes * 4} images de ce personnage : « ${sujet} ». Vu de côté, tourné vers la DROITE.\n\nDisposition : ${lignes} lignes de 4 images, dans une grille régulière. Un espace vide d'au moins une demi-largeur de personnage sépare les images, rien ne se touche, même bras et jambes tendus. Toutes les images à la même échelle : la tête a partout la même taille. Exactement le nombre d'images demandé.\n\n${poses}\n\n${regles} Le personnage est TOUJOURS SEUL.\n\n${STYLE}`;

export const PROMPTS_POSES_SKATE: Readonly<Record<string, string>> = {
  p8_skate_rampe: planche(
    'les figures de rampe et de mur',
    2,
    `Ligne 1 :
1. DROP IN, au bord : debout, bien droit, le pied arrière sur la queue de la planche, l'avant de la planche levé dans le vide, bras écartés, regard vers le bas.
2. DROP IN, il plonge : la planche penchée nez vers le BAS à 45°, genoux très pliés, buste jeté en avant, bras en arrière.
3. HANDPLANT, il se lance : accroupi très bas sur la planche, une main tient le bord de la planche entre ses pieds, l'autre main descend vers le sol à droite.
4. HANDPLANT, tête en bas : le corps complètement RENVERSÉ, en équilibre sur UN SEUL bras bien tendu, la tête en bas, les pieds en haut, genoux pliés, la planche au-dessus de ses pieds, roues vers le ciel, tenue par l'autre main.

Ligne 2 :
5. HANDPLANT, jambes tendues : la même pose renversée sur un bras, mais les deux jambes tendues bien droites vers le ciel, la planche tout en haut, collée à ses semelles.
6. WALL RIDE : il roule sur un mur invisible placé à DROITE. La planche est VERTICALE, ses roues tournées vers la DROITE ; le corps est presque à l'horizontale, accroupi, la tête vers la gauche, un bras tendu vers l'arrière.
7. BONELESS, appui : le pied AVANT posé au sol, jambe tendue, l'autre genou levé ; la main arrière tient la planche par le milieu, en l'air contre sa cuisse.
8. BONELESS, en l'air : en plein saut, très haut, genoux remontés contre lui, il ramène la planche sous ses pieds avec la main, l'autre bras levé vers le ciel, bouche ouverte.`,
    `${PLANCHE} La rampe et le mur sont INVISIBLES : ne les dessine pas. Chaque pose se reconnaît à sa silhouette seule.`,
  ),
  p8_skate_vie: planche(
    'la vie du skateur entre deux figures',
    3,
    `Ligne 1 :
1. RAMASSER, il appuie : à pied, une jambe au sol, l'autre pied qui écrase la queue de la planche, dont le nez se lève en diagonale.
2. RAMASSER, il attrape : la planche est dressée presque à la verticale devant lui, il se penche et tend la main vers le nez de la planche.
3. RAMASSER, il la tient : bien droit, la planche debout à la verticale à côté de lui, une main posée sur son nez.
4. FÊTER : debout sur sa planche, le poing avant levé très haut vers le ciel, bouche grande ouverte de joie, yeux fermés.

Ligne 2 :
5. GAMELLE, ça bloque : debout sur la planche qui s'arrête net, buste projeté en avant, bras qui moulinent, yeux écarquillés.
6. GAMELLE, il décolle : projeté vers la droite, corps en diagonale tête en avant, bras écartés, jambes derrière. SANS planche.
7. GAMELLE, vol plané : complètement à l'horizontale dans les airs, bras tendus devant lui, bouche ouverte qui crie. SANS planche.
8. GAMELLE, à plat ventre : étalé au sol sur le ventre, tête à droite, joue par terre, bras devant lui, une jambe pliée en l'air. SANS planche.

Ligne 3 :
9. TAPER, planche levée : à pied, il tient la planche par le nez, à la verticale, la queue levée au-dessus du sol, l'air admiratif.
10. TAPER, planche au sol : la même pose, un peu plus penché, la queue de la planche qui frappe le sol, bouche ouverte qui encourage.
11. DÉSÉQUILIBRE, en arrière : debout sur la planche penchée, buste rejeté en arrière, un bras très haut, l'autre très bas, grimace.
12. DÉSÉQUILIBRE, en avant : debout sur la planche, buste plié en avant, les deux bras qui font l'hélice, un genou rentré, grimace.`,
    `${PLANCHE} Elle est absente des images 6, 7 et 8 : seul le corps est dessiné. ${EXPRESSIONS} Aucune blessure.`,
  ),
  p8_attente: planche(
    "il attend qu'on joue avec lui, puis il s'endort",
    3,
    `Ligne 1 :
1. REGARDE AUTOUR, devant : debout, il se penche un peu vers la droite, une main au-dessus des yeux pour voir loin.
2. REGARDE AUTOUR, derrière : debout, le corps vers la droite, la tête tournée vers la GAUCHE par-dessus son épaule.
3. SE GRATTE LA TÊTE : une main sur le haut de la tête, sourcils froncés, il ne comprend pas.
4. REGARDE LE JOUEUR : tourné de FACE vers nous, poings sur les hanches, un sourcil levé, comme pour dire « alors, on joue ? ».

Ligne 2 :
5. ESSOUFFLÉ, image 1 : plié en avant, les deux mains sur les genoux, bouche ouverte.
6. ESSOUFFLÉ, image 2 : la même pose, le dos plus haut, la tête relevée, il reprend son souffle.
7. IL A FROID : bras serrés autour de lui, épaules remontées, genoux rentrés, dents serrées.
8. S'ÉTIRE : sur la pointe des pieds, les deux bras tendus au-dessus de la tête, yeux fermés.

Ligne 3 :
9. BÂILLE : bouche grande ouverte, une main devant, yeux plissés.
10. ASSIS : assis par terre, jambes croisées, mains sur les genoux, tranquille.
11. S'ENDORT : debout, la tête tombée en avant, yeux fermés, bras ballants, genoux qui plient.
12. DORT : allongé au sol sur le dos, tête à gauche, yeux fermés, bouche entrouverte, mains sur le ventre.`,
    `La planche de skate de la référence n'apparaît sur AUCUNE image : il est à pied, les mains vides. ${EXPRESSIONS}`,
  ),
};
