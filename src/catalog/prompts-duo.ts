/* Prompts du duo de skate : celui qui n'est pas joué suit l'autre en le filmant, réagit à ce qu'il fait, et
   les deux riders font une figure ensemble quand ils se passent le relais. Une planche = 6 POSES CLÉS (une
   seule image par geste), comme les spéciaux. À joindre : l'image 8 bits du personnage sur sa planche. */

const REFERENCE =
  "À partir de l'image de référence jointe du personnage « {nom} » (garde exactement le même visage, la même coiffure ou le même casque, la même corpulence, les mêmes vêtements et les mêmes couleurs, dans le même pixel art 8 bits, avec la même taille de pixel)";

const DISPOSITION =
  'Disposition : 3 lignes de 2 images, bien espacées, sans jamais se toucher (même bras et jambes tendus). Toutes les images à la même échelle que la référence, et toujours tournées vers la DROITE. Chaque pose se reconnaît à sa silhouette seule. Pas de texte, pas d’ombre au sol, pas d’effets, pas de traits de vitesse.';

const PLANCHE =
  'La planche de skate est celle de la référence (même forme, mêmes couleurs, deux paires de roues), dessinée sur chaque image.';

const CAMERA =
  'Sur les 6 images, il tient dans sa main AVANT (celle de droite) une petite caméra de skate : un boîtier noir compact, un gros objectif rond gris clair pointé vers la DROITE, une poignée sur le dessus et un petit point rouge allumé. Toujours la même caméra, à la même taille, bien lisible. L’autre main est libre. Aucun autre objet dans les mains, ni crosse ni téléphone.';

const FOND =
  'Fond : PNG à fond transparent (pas de fond gris, pas de damier, pas de couleur unie). Le personnage est toujours SEUL : ne dessine jamais un deuxième personnage, ni une main qui ne soit pas à lui.';

const planche = (sujet: string, regles: string, poses: string) =>
  `${REFERENCE}, dessine UNE planche de 6 POSES CLÉS : ${sujet}. Une seule image par pose, chacune unique. Vu de côté, tourné vers la DROITE.\n\n${regles} ${PLANCHE}\n\n${DISPOSITION}\n\n${poses}\n\n${FOND}`;

export const PROMPTS_DUO: Readonly<Record<string, string>> = {
  p8_skate_filme: planche(
    'il suit son copain en skate et le FILME, comme dans une vidéo de skate',
    CAMERA,
    `Ligne 1, image 1 « Il roule et filme » : les deux pieds sur la planche, genoux souples, le bras avant tendu vers la droite avec la caméra à hauteur de poitrine, l'autre bras écarté derrière pour l'équilibre, les yeux sur ce qu'il filme, petit sourire.
Ligne 1, image 2 « Il pousse et filme » : le pied avant sur la planche, le pied arrière qui pousse loin derrière lui au sol, buste penché en avant, la caméra toujours tendue devant lui, bien stable.
Ligne 2, image 1 « Il saute et filme » : en l'air, genoux repliés contre lui, la planche à plat collée sous ses pieds, la caméra tendue devant lui, l'autre bras levé derrière.
Ligne 2, image 2 « Il fait un kickflip et filme » : en l'air, genoux très hauts, la planche détachée de ses pieds, retournée sous lui avec ses quatre roues visibles, la caméra toujours tendue devant lui.
Ligne 3, image 1 « Il filme au ras du sol » : très accroupi sur la planche qui roule, presque assis sur ses talons, le bras avant tendu vers le bas et l'avant, la caméra juste au-dessus du sol, l'autre main posée sur l'arrière de la planche.
Ligne 3, image 2 « Il attend et filme » : à l'arrêt, le pied arrière au sol, le pied avant posé sur la planche, bien droit, la caméra levée devant ses yeux, un œil fermé pour viser.`,
  ),
  p8_skate_filme_vie: planche(
    'il filme son copain en skate et RÉAGIT à ce qu’il voit, avec des expressions très exagérées, façon dessin animé',
    `${CAMERA} Il est debout sur sa planche qui roule, les deux pieds dessus, sauf quand c'est précisé.`,
    `Ligne 1, image 1 « Content » : l'autre poing levé bien haut au-dessus de la tête, grand sourire bouche ouverte, la caméra toujours pointée vers la droite.
Ligne 1, image 2 « Complètement fou » : il bondit de joie au-dessus de sa planche restée au sol, genoux pliés, l'autre bras tendu vers le ciel, bouche grande ouverte qui crie, la caméra brandie à bout de bras.
Ligne 2, image 1 « Surpris » : buste rejeté en arrière, sourcils très hauts, yeux ronds, bouche en O, l'autre main plaquée sur le dessus de la tête, la caméra un peu baissée.
Ligne 2, image 2 « Il a peur pour lui » : recroquevillé, épaules remontées, genoux rentrés, dents serrées en grimace, l'autre main devant les yeux avec les doigts écartés pour regarder quand même, la caméra tenue à bout de bras le plus loin possible.
Ligne 3, image 1 « Il se moque » : plié en deux de rire, yeux fermés, bouche grande ouverte, l'autre main qui se tient le ventre, la caméra qui pend au bout du bras avant mais filme toujours vers la droite.
Ligne 3, image 2 « Respect » : bien campé, la tête et le corps tournés vers la DROITE comme sur les autres images, menton relevé, sourire en coin, l'autre bras tendu vers la DROITE, pouce levé, la caméra tenue contre l'épaule.`,
  ),
  p8_skate_duo: planche(
    'la moitié d’une figure à DEUX en skate : il fait le geste vers un copain qui n’est PAS dessiné (le jeu le placera en face de lui)',
    `Sur les 6 images il n'a RIEN dans les mains.`,
    `Ligne 1, image 1 « High five » : en l'air, la planche collée sous ses pieds, genoux pliés, le bras avant tendu vers la droite et vers le haut, paume grande ouverte à hauteur de sa tête, prêt à claquer, grand sourire.
Ligne 1, image 2 « Fist bump » : en l'air, la planche collée sous ses pieds, le bras avant tendu bien droit vers la droite à hauteur d'épaule, poing fermé, l'autre bras en arrière, air déterminé.
Ligne 2, image 1 « Accolade » : en l'air, la planche collée sous ses pieds, les deux bras grands ouverts qui se referment vers la droite comme pour serrer quelqu'un très fort, tête penchée sur le côté, yeux fermés, grand sourire.
Ligne 2, image 2 « Choc de torses » : en l'air, corps cambré, le torse bombé projeté vers la droite, les deux bras rejetés en arrière, poings fermés, la planche collée sous ses pieds, bouche ouverte qui crie.
Ligne 3, image 1 « Dos à dos » : debout sur la planche, bras croisés sur la poitrine, le dos appuyé vers la gauche contre quelqu'un qu'on ne voit pas, un genou plié, menton levé, sourire de star.
Ligne 3, image 2 « Porté » : debout bien droit sur sa planche, jambes écartées et solides, les deux bras tendus à la verticale au-dessus de la tête, paumes à plat vers le ciel comme s'il portait un trophée, bouche ouverte, fier.`,
  ),
  // les deux ensemble, sans planche ni caméra : les deux références à joindre, les planches sont ajoutées par script
  // (pour un autre que MAT, adapter sa description entre parenthèses)
  p8_skate_tandem: `À partir des DEUX images de référence jointes, « {nom} » (le grand, barbe grise, t-shirt noir, jean) et « MAR-1 » (casque blanc, maillot bleu marine et orange), garde exactement les mêmes visages, les mêmes corpulences, les mêmes vêtements et les mêmes couleurs, dans le même pixel art 8 bits, avec la même taille de pixel. Dessine UNE planche de 6 FIGURES ACROBATIQUES À DEUX, en plein vol : à chaque fois {nom} et MAR-1 ENSEMBLE, accrochés l'un à l'autre, comme une seule silhouette. Vu de côté, tournés vers la DROITE.

AUCUNE PLANCHE DE SKATE : les références en montrent une, ne la dessine JAMAIS. Le jeu l'ajoutera ensuite. Les pieds sont bien visibles, à plat comme s'ils étaient posés sur une planche invisible. Rien dans les mains : pas de caméra, pas d'accessoire.

Disposition : 3 lignes de 2 figures, bien espacées, sans que deux figures se touchent (même bras et jambes tendus). Exactement 2 personnages par figure, soit 12 en tout. {nom} est toujours un peu plus grand que MAR-1, et l'échelle est la même partout. Expressions exagérées, façon dessin animé. Chaque figure se reconnaît à sa silhouette seule.

Ligne 1, figure 1 « Piggyback Grab » : MAR-1 est accroché sur le dos de {nom}, un bras autour de ses épaules, l'autre poing levé vers le ciel, il rit. {nom} est très accroupi, genoux contre lui, une main descendue juste sous ses pieds, doigts refermés comme s'il attrapait une planche, l'autre bras tendu derrière.
Ligne 1, figure 2 « Cross Grab » : face à face, tous les deux accroupis en l'air, genoux remontés, front contre front. Chacun tend un bras vers le bas pour attraper sous les pieds de l'autre, les deux bras se croisent en X. L'autre bras est levé derrière.
Ligne 2, figure 1 « Double Superman » : les deux corps à l'horizontale, allongés dans le vide vers la droite, MAR-1 juste au-dessus de {nom}, une main posée sur son épaule. Chacun a l'autre poing tendu devant, jambes tendues derrière, bouche ouverte qui crie.
Ligne 2, figure 2 « Wheelbarrow » : {nom} est debout, genoux fléchis, et tient les deux chevilles de MAR-1. MAR-1 est à l'horizontale devant lui, vers la droite, les bras grands ouverts comme un avion, très fier.
Ligne 3, figure 1 « Helicopter » : {nom}, penché en arrière, tient MAR-1 par les deux mains et le fait tournoyer. MAR-1 vole à l'horizontale vers la droite, jambes tendues au loin. Tous les deux ont la bouche grande ouverte.
Ligne 3, figure 2 « Leapfrog » : MAR-1 passe par-dessus {nom} à saute-mouton, les deux mains appuyées sur ses épaules, jambes écartées en grand écart. {nom} est accroupi dessous, il rentre la tête et lève les yeux vers lui, inquiet.

INTERDIT : planche de skate, roues, caméra, troisième personnage, membre en trop, texte, nom des figures, ombre au sol, effets, traits de vitesse, décor.

Rappel : vrai pixel art sur une grille régulière, aucun anticrénelage ; PNG à FOND TRANSPARENT (pas de fond gris, pas de damier, pas de couleur unie).`,
};
