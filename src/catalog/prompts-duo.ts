/* Prompts du duo de skate : celui qui n'est pas joué suit l'autre en le filmant, réagit à ce qu'il fait, et
   les deux riders font une figure ensemble quand ils se passent le relais. Une planche = 6 POSES CLÉS (une
   seule image par geste), comme les spéciaux. À joindre : l'image 8 bits du personnage sur sa planche. */

import { PROMPTS_TANDEM } from './prompts-tandem';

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
  ...PROMPTS_TANDEM,
};
