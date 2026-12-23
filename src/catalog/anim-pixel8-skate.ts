/* Look 8 bits : skate, pour un jeu de skate 2D vu de côté. Contrairement aux véhicules, la planche EST
   dessinée : les flips la font tourner sous les pieds, les grabs la font tenir à la main, les grinds la
   posent sur un rail. Le rail, la rampe et le mur restent invisibles : le jeu les dessine. Animations
   nommées p8_sk_…, tourné vers la droite, 4 images au plus. */
import { seg, type SheetSpec } from './anim-types';

/** Rappel commun : la planche est dessinée, toujours la même. */
const PLANCHE =
  'chaque trick a sa propre image clé, jamais recopiée d’une autre ligne ; la planche de skate est dessinée, toujours la même sur chaque image : une planche 8 bits simple (plateau, deux paires de roues), aux couleurs du personnage';

/** Rappel de la planche « il filme » : la caméra dans les mains, et rien d'autre (pas de crosse). */
const CAMERA =
  'il tient à deux mains une petite caméra de poing noire à poignée, objectif rond bien visible pointé vers la DROITE, à hauteur de poitrine, toujours la même et à la même taille sur chaque image, les yeux sur ce qu’il filme ; aucun autre objet dans les mains, ni crosse ni accessoire';

const skate = (
  spec: Omit<SheetSpec, 'family' | 'view' | 'priority'>,
): Omit<SheetSpec, 'family' | 'view'> => ({
  ...spec,
  priority: 2,
  use: `${spec.use} ${PLANCHE[0]!.toUpperCase()}${PLANCHE.slice(1)}.`,
});

export const PIXEL8_SKATE_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  skate({
    id: 'p8_skate_base',
    label: '8 bits skate : rouler, ollie, manual',
    use: 'La base d’un jeu de skate : pousser, rouler, sauter (ollie), tenir en équilibre, tomber.',
    rows: [
      [
        seg(
          'p8_sk_pousse',
          'Pousser',
          4,
          8,
          `le pied avant sur la planche, il pousse au sol avec le pied arrière puis le remet sur la planche (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_roule',
          'Rouler',
          2,
          4,
          `les deux pieds sur la planche, genoux souples, bras détendus (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_ollie',
          'Ollie',
          4,
          10,
          `accroupi, il claque l’arrière de la planche au sol, monte en l’air en ramenant la planche à plat sous ses pieds, genoux repliés (${PLANCHE})`,
        ),
        seg(
          'p8_sk_reception',
          'Réception',
          2,
          8,
          `il retombe sur la planche, les genoux plient fort pour amortir, puis il se relève (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_manual',
          'Manual',
          2,
          4,
          `en équilibre sur les roues arrière, l’avant de la planche levé, les bras écartés qui corrigent (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_chute',
          'Chute',
          4,
          10,
          `la planche part en avant sans lui, il bascule en arrière et tombe sur les fesses, la planche roule plus loin (${PLANCHE})`,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_flips',
    label: '8 bits skate : kickflip, heelflip, shove-it, tre flip',
    use: 'Les flips : la planche tourne sous ses pieds pendant le saut, puis il retombe dessus.',
    rows: [
      [
        seg(
          'p8_sk_kickflip',
          'Kickflip',
          4,
          12,
          `il saute, le pied avant chasse la planche qui fait un tour complet sur sa longueur sous lui, il la rattrape des pieds et se réceptionne ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche inclinée sur le côté, ses roues tournées vers nous (${PLANCHE})`,
        ),
        seg(
          'p8_sk_heelflip',
          'Heelflip',
          4,
          12,
          `comme un kickflip mais la planche tourne dans l’autre sens, chassée du talon ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche inclinée de l’autre côté, son dessus (le grip) tourné vers nous, talon avant tendu (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_shoveit',
          'Pop shove-it',
          4,
          12,
          `il saute et la planche fait un demi-tour à plat sous ses pieds (on la voit de dessus à mi-chemin), puis il retombe dessus ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche vue de dessus, en travers sous lui comme un trait court, roues invisibles (${PLANCHE})`,
        ),
        seg(
          'p8_sk_treflip',
          '360 flip',
          4,
          12,
          `il saute haut, la planche tourne à la fois sur sa longueur et à plat, un tour complet, il la rattrape et se réceptionne ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche à la fois en travers et retournée, roues en haut (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_hardflip',
          'Hardflip',
          4,
          12,
          `la planche se dresse verticalement entre ses jambes en tournant, puis revient à plat sous ses pieds ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche DEBOUT à la verticale entre ses jambes écartées (${PLANCHE})`,
        ),
        seg(
          'p8_sk_impossible',
          'Impossible',
          4,
          12,
          `la planche s’enroule autour de son pied arrière, un tour complet de bout en bout, puis il retombe dessus ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche dressée verticalement derrière lui, enroulée autour de son pied arrière, pied avant levé (${PLANCHE})`,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_grabs',
    label: '8 bits skate : indy, melon, method, stalefish',
    use: 'Les grabs en l’air : il attrape la planche d’une main et la tient, puis la lâche avant de retomber.',
    rows: [
      [
        seg(
          'p8_sk_indy',
          'Indy',
          3,
          8,
          `en l’air, genoux repliés, la main arrière attrape le bord de la planche entre ses pieds côté orteils, puis il lâche ; IMAGE CLÉ qui le distingue des autres tricks : image 2, main arrière sur le bord de la planche, au milieu, entre ses pieds (${PLANCHE})`,
        ),
        seg(
          'p8_sk_melon',
          'Melon',
          3,
          8,
          `en l’air, la main avant passe entre les jambes et attrape le bord de la planche côté talons, puis il lâche ; IMAGE CLÉ qui le distingue des autres tricks : image 2, main avant tendue vers le bas entre ses jambes, sur le bord de la planche (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_method',
          'Method',
          3,
          8,
          `en l’air, il cambre le dos, ramène la planche derrière lui à hauteur de hanche, tenue de la main avant, l’autre bras tendu, puis il revient ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche ramenée derrière ses fesses, presque verticale, dos cambré, bras libre tendu vers l’avant (${PLANCHE})`,
        ),
        seg(
          'p8_sk_stalefish',
          'Stalefish',
          3,
          8,
          `en l’air, la main arrière passe derrière la jambe arrière et attrape le bord côté talons, puis il lâche ; IMAGE CLÉ qui le distingue des autres tricks : image 2, bras arrière derrière sa jambe arrière, la main sur la planche (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_nosegrab',
          'Nose grab',
          3,
          8,
          `en l’air, il se penche en avant et attrape le bout avant de la planche, puis il lâche ; IMAGE CLÉ qui le distingue des autres tricks : image 2, penché en avant, jambe avant pliée, main sur le BOUT AVANT, planche inclinée nez en haut (${PLANCHE})`,
        ),
        seg(
          'p8_sk_tailgrab',
          'Tail grab',
          3,
          8,
          `en l’air, il se penche en arrière et attrape le bout arrière de la planche, puis il lâche ; IMAGE CLÉ qui le distingue des autres tricks : image 2, penché en arrière, main sur le BOUT ARRIÈRE, planche inclinée queue en haut (${PLANCHE})`,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_street',
    label: '8 bits skate : grinds et slides',
    use: 'Le street : glisser sur un rail ou un muret invisible, posé à hauteur des roues.',
    rows: [
      [
        seg(
          'p8_sk_5050',
          '50-50',
          2,
          6,
          `les deux axes de la planche posés sur un rail invisible, il glisse droit, bras écartés ; IMAGE CLÉ qui le distingue des autres tricks : planche bien à plat, droite, debout bien droit (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_boardslide',
          'Boardslide',
          2,
          6,
          `la planche en travers sur le rail (on voit le plateau de dessus), le milieu du plateau sur le rail, il glisse de côté ; IMAGE CLÉ qui le distingue des autres tricks : planche EN TRAVERS (vue de dessus, un trait court), corps tourné de face (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_noseslide',
          'Noseslide',
          2,
          6,
          `seul le bout avant de la planche frotte sur le rebord, l’arrière levé, le poids sur le pied avant ; IMAGE CLÉ qui le distingue des autres tricks : planche penchée nez en bas, queue levée haut, accroupi sur le pied avant (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_crooked',
          'Crooked grind',
          2,
          6,
          `sur l’axe avant seulement, la planche un peu de travers, l’arrière levé, penché vers l’avant ; IMAGE CLÉ qui le distingue des autres tricks : planche penchée nez en bas et un peu en travers, il se penche vers l’avant, bras en avant (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_entree_rail',
          'Sauter sur le rail',
          3,
          10,
          `ollie, il monte en l’air, puis pose la planche sur un rail invisible plus haut que le sol (${PLANCHE})`,
        ),
        seg(
          'p8_sk_sortie_rail',
          'Sortir du rail',
          3,
          10,
          `il saute du rail, la planche à plat sous ses pieds, et retombe plus bas en pliant les genoux (${PLANCHE})`,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_rampe',
    label: '8 bits skate : rampe, wallride, handplant',
    use: 'La rampe et les figures de style. La rampe et le mur sont invisibles : le jeu les dessine.',
    rows: [
      [
        seg(
          'p8_sk_drop',
          'Drop in',
          4,
          8,
          `debout en haut d’une rampe invisible, l’arrière de la planche sur le rebord, il bascule le poids en avant et plonge dans la pente ; IMAGE CLÉ qui le distingue des autres tricks : image 1, planche en bascule, roues avant en l’air au-dessus du vide (${PLANCHE})`,
        ),
        seg(
          'p8_sk_fakie',
          'Rouler en fakie',
          2,
          4,
          `il roule à reculons, toujours tourné vers la droite, en regardant par-dessus son épaule (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_rock',
          'Rock to fakie',
          4,
          8,
          `en haut de la rampe, il pose le milieu de la planche sur le rebord, bascule l’avant par-dessus, puis repart en arrière ; IMAGE CLÉ qui le distingue des autres tricks : image 2, planche à cheval sur le rebord, nez dans le vide (${PLANCHE})`,
        ),
        seg(
          'p8_sk_handplant',
          'Handplant',
          4,
          8,
          `en haut de la rampe, il pose une main au sol et se retrouve tête en bas, la planche tenue de l’autre main contre ses pieds, puis redescend (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_wallride',
          'Wallride',
          4,
          10,
          `ollie vers un mur invisible à droite, il y roule à la verticale, roues contre le mur, puis retombe au sol ; IMAGE CLÉ qui le distingue des autres tricks : image 2, corps à l’horizontale, planche VERTICALE contre le mur à droite (${PLANCHE})`,
        ),
        seg(
          'p8_sk_boneless',
          'Boneless',
          3,
          10,
          `il pose le pied avant au sol, attrape la planche de la main arrière, saute en l’air avec elle et la remet sous ses pieds ; IMAGE CLÉ qui le distingue des autres tricks : image 2, un pied au sol, la planche tenue à la main au-dessus du sol (${PLANCHE})`,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_vie',
    label: '8 bits skate : ramasser, porter, gamelles, fête',
    use: 'Tout ce qui rend un skateur crédible entre deux figures : ramasser sa planche, la porter, se rater, fêter.',
    rows: [
      [
        seg(
          'p8_sk_kickup',
          'Ramasser la planche',
          3,
          8,
          `à pied, il appuie du pied sur l’arrière de la planche au sol, elle se lève et il l’attrape à la main (${PLANCHE})`,
        ),
        seg(
          'p8_sk_porte',
          'Marcher planche à la main',
          4,
          8,
          `il marche, la planche tenue par un axe le long de la jambe (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_gamelle_rail',
          'Gamelle sur le rail',
          4,
          10,
          `en grind, la planche se bloque, il est projeté en avant, fait un vol plané et tombe à plat ventre, la planche partie derrière (${PLANCHE})`,
        ),
        seg(
          'p8_sk_wobble',
          'Déséquilibre',
          2,
          10,
          `trop vite, la planche tremble, il agite les bras pour ne pas tomber (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_fete',
          'Fêter un trick',
          2,
          6,
          `il roule sur la planche, le poing levé vers le ciel, la bouche ouverte de joie (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_tape_planche',
          'Taper la planche',
          2,
          8,
          `à pied, il frappe sa planche contre le sol à petits coups, pour applaudir le trick d’un autre (${PLANCHE})`,
          true,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_elan',
    label: '8 bits skate : élan sur place, départ',
    use: 'Prendre de l’élan à l’arrêt : un pied sur la planche, l’autre court sur place, puis il part en trombe.',
    rows: [
      [
        seg(
          'p8_sk_elan_debut',
          'Début de l’élan',
          3,
          14,
          `un pied sur la planche, l’autre se met à courir au sol sans avancer, un petit filet de fumée sort des roues (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_elan',
          'Élan sur place',
          3,
          14,
          `le pied au sol court sur place à toute vitesse, les roues chauffent, un gros nuage de fumée derrière lui (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_depart',
          'Départ',
          4,
          12,
          `il pose le second pied sur la planche et part en trombe, penché en avant, la fumée restée derrière (${PLANCHE})`,
        ),
      ],
    ],
  }),
  skate({
    id: 'p8_skate_filme',
    label: '8 bits skate : il suit et filme',
    use: 'Le copain qui suit le rider en le filmant : il roule, pousse, saute et fait des flips, la caméra toujours dans les mains.',
    rows: [
      [
        seg(
          'p8_sk_filme_roule',
          'Rouler en filmant',
          2,
          4,
          `les deux pieds sur la planche, genoux souples ; ${CAMERA} (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_filme_pousse',
          'Pousser en filmant',
          4,
          8,
          `le pied avant sur la planche, il pousse au sol avec le pied arrière puis le remet dessus, le haut du corps stable ; ${CAMERA} (${PLANCHE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_sk_filme_saut',
          'Ollie en filmant',
          4,
          10,
          `accroupi, il claque l’arrière de la planche, monte en l’air la planche à plat sous ses pieds, puis genoux repliés tout en haut ; ${CAMERA} (${PLANCHE})`,
        ),
        seg(
          'p8_sk_filme_flip',
          'Kickflip en filmant',
          4,
          12,
          `en l’air, la planche se détache de ses pieds et fait un tour complet sur sa longueur sous lui, il la rattrape ; IMAGE CLÉ : image 2, planche retournée, roues vers nous ; ${CAMERA} (${PLANCHE})`,
        ),
      ],
      [
        seg(
          'p8_sk_filme_bas',
          'Filmer au ras du sol',
          2,
          4,
          `très accroupi sur la planche qui roule, un bras tendu vers l’avant, la caméra au ras du sol pour filmer les roues de l’autre ; ${CAMERA.replace('à deux mains', 'd’une main').replace('à hauteur de poitrine', 'au ras du sol')} (${PLANCHE})`,
          true,
        ),
        seg(
          'p8_sk_filme_attend',
          'Attendre en filmant',
          2,
          3,
          `à l’arrêt, un pied sur la planche et l’autre au sol, il continue de filmer en se balançant un peu ; ${CAMERA} (${PLANCHE})`,
          true,
        ),
      ],
    ],
  }),
];
