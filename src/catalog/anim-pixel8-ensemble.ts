/* Look 8 bits : avec les autres et en véhicule. Le personnage interagit avec un autre personnage, toujours
   placé à sa droite et jamais dessiné : le jeu met deux héros face à face (l'un retourné en miroir) et
   leurs gestes se répondent (une main tendue, l'autre qui la serre). Les véhicules, eux, sont dessinés avec le
   personnage (voiture, vélo, moto, skate, trottinette, surf, luge, poney), dans une case deux fois plus large
   (norme.vehicule) ; l'échelle vient de l'image la plus haute (`vehicle.tallest`, en tailles debout). */
import { seg, type SheetSpec } from './anim-types';

const AUTRE = 'l’autre personnage, à sa droite, n’est pas dessiné';
/** Le véhicule est dessiné avec le personnage, collé à lui : la découpe de la planche en fait une seule image. */
const avec = (vehicule: string): string =>
  `dessine aussi ${vehicule}, de profil, en entier, à la même échelle que le personnage, collé à lui pour former un seul bloc`;
const VOITURE = avec(
  'une petite voiture rétro compacte et arrondie (à peine deux fois plus longue que le personnage n’est haut), portière côté spectateur',
);
const VELO = avec('le vélo');
const MOTO = avec('une petite moto');

export const PIXEL8_TOGETHER_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  {
    id: 'p8_ensemble',
    label: '8 bits : tope-là, câlin, donner, aider',
    priority: 2,
    use: `Les gestes amicaux envers un autre personnage (${AUTRE}) : deux héros face à face les jouent ensemble.`,
    rows: [
      [
        seg('p8_tope', 'Tope-là', 3, 10, `il lève la main et tape dans une main levée devant lui (${AUTRE})`),
        seg(
          'p8_poignee_main',
          'Serrer la main',
          2,
          6,
          `il tend la main droite devant lui à hauteur de taille et la secoue de haut en bas (${AUTRE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_calin',
          'Câlin',
          3,
          6,
          `il ouvre grand les bras, avance d’un pas et referme les bras autour de quelqu’un, les yeux fermés (${AUTRE})`,
        ),
        seg(
          'p8_consoler',
          'Consoler',
          2,
          4,
          `il tend le bras et tapote doucement une épaule devant lui, l’air bienveillant (${AUTRE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_donner',
          'Donner',
          2,
          6,
          `il tend vers la droite, à deux mains, un petit paquet cadeau, avec un sourire (${AUTRE})`,
        ),
        seg(
          'p8_aider',
          'Aider à se relever',
          2,
          6,
          `penché en avant, il tend la main vers le sol devant lui puis tire vers le haut (${AUTRE})`,
        ),
      ],
    ],
  },
  {
    id: 'p8_ensemble_2',
    label: '8 bits : chuchoter, se disputer, bousculer',
    priority: 3,
    use: `Les relations plus vives : secrets, disputes, bousculades (${AUTRE}). De quoi raconter une histoire.`,
    rows: [
      [
        seg(
          'p8_chuchoter',
          'Chuchoter',
          2,
          4,
          `penché vers la droite, une main en coin devant la bouche, il glisse un secret à l’oreille de quelqu’un (${AUTRE})`,
          true,
        ),
        seg(
          'p8_dispute',
          'Se disputer',
          2,
          8,
          `penché en avant, il crie en pointant l’index vers quelqu’un devant lui, l’autre poing serré (${AUTRE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_bousculer',
          'Bousculer',
          3,
          10,
          `il pousse quelqu’un devant lui des deux mains, d’un coup sec, puis se redresse (${AUTRE})`,
        ),
        seg(
          'p8_bouscule',
          'Être bousculé',
          3,
          10,
          'poussé à la poitrine, il recule de deux pas à reculons en battant des bras, toujours tourné vers la droite',
        ),
      ],
      [
        seg(
          'p8_entrainer',
          'Entraîner par la main',
          4,
          8,
          `il marche vers la droite en regardant derrière lui, le bras tendu en arrière comme s’il tirait quelqu’un par la main (${AUTRE})`,
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_voiture',
    vehicle: { tallest: 1 },
    label: '8 bits : monter en voiture, conduire',
    priority: 2,
    use: 'Entrer dans une petite voiture, la conduire (vu à travers la vitre), en sortir. La voiture est dessinée avec le personnage.',
    rows: [
      [
        seg(
          'p8_v_monter',
          'Monter en voiture',
          4,
          8,
          `il ouvre la portière de la voiture, se baisse, glisse une jambe puis le buste et s’assoit au volant (${VOITURE})`,
        ),
        seg(
          'p8_v_conduire',
          'Conduire',
          2,
          4,
          `assis au volant, on le voit à travers la vitre, il tourne un peu le volant d’un côté puis de l’autre (${VOITURE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_klaxon',
          'Klaxonner',
          2,
          8,
          `assis au volant, il frappe le centre du volant du plat de la main, la bouche ouverte (${VOITURE})`,
        ),
        seg(
          'p8_v_secoue',
          'Route qui secoue',
          2,
          10,
          `assis au volant, la voiture rebondit sur ses roues et lui est secoué, les cheveux qui rebondissent (${VOITURE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_descendre',
          'Descendre de voiture',
          4,
          8,
          `il ouvre la portière, pivote, pose un pied dehors, se relève à côté de la voiture et referme la portière (${VOITURE})`,
        ),
      ],
    ],
  },
  {
    id: 'p8_deux_roues',
    vehicle: { tallest: 1.2 },
    label: '8 bits : vélo, moto, chute',
    priority: 2,
    use: 'Rouler à vélo ou à moto, et tomber. Le vélo ou la moto est dessiné avec le personnage.',
    rows: [
      [
        seg(
          'p8_v_velo',
          'Pédaler',
          4,
          8,
          `assis sur la selle, le buste penché en avant, les mains au guidon, ses jambes font un tour de pédale complet et les roues tournent (${VELO})`,
          true,
        ),
        seg(
          'p8_v_danseuse',
          'En danseuse',
          2,
          8,
          `debout sur les pédales, il se balance de gauche à droite en appuyant fort, le vélo penche avec lui (${VELO})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_moto',
          'Moto',
          2,
          10,
          `assis sur la moto, très penché en avant, les bras tendus sur le guidon, il vibre légèrement (${MOTO})`,
          true,
        ),
        seg(
          'p8_v_wheelie',
          'Cabrer',
          2,
          6,
          `assis sur la moto, il se penche en arrière, les bras tendus : la roue avant se lève (${MOTO})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_chute',
          'Passer par-dessus le guidon',
          4,
          10,
          `la roue avant du vélo bute, il est projeté par-dessus le guidon, fait un vol plané les bras en avant et atterrit à plat ventre devant le vélo couché (${VELO} ; le vélo reste collé à lui ou à son pied sur chaque image)`,
        ),
      ],
    ],
  },
  {
    id: 'p8_glisse',
    vehicle: { tallest: 1.45 },
    label: '8 bits : skate, trottinette, surf, cheval',
    priority: 3,
    use: 'Les autres façons de rouler ou de glisser. Planche, trottinette, luge et poney sont dessinés avec le personnage.',
    rows: [
      [
        seg(
          'p8_v_skate',
          'Skate',
          2,
          6,
          `debout de profil, genoux fléchis, bras écartés, il glisse sur sa planche de skate (${avec('la planche de skate sous ses pieds')})`,
          true,
        ),
        seg(
          'p8_v_trottinette',
          'Trottinette',
          4,
          8,
          `un pied posé sur la trottinette, les mains sur le guidon, il pousse au sol avec l’autre pied (${avec('la trottinette')})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_surf',
          'Surf',
          2,
          4,
          `debout sur la planche de surf, jambes écartées et fléchies, bras ouverts, il se penche d’avant en arrière pour garder l’équilibre (${avec('la planche de surf, avec un peu d’écume dessous')})`,
          true,
        ),
        seg(
          'p8_v_luge',
          'Luge',
          2,
          6,
          `assis sur la luge, les jambes tendues devant lui, il tient la corde à deux mains, les cheveux au vent (${avec('la luge')})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_cheval',
          'Galoper à cheval',
          4,
          10,
          `à califourchon sur un poney, une main aux rênes, il rebondit au rythme du galop, le poney galope (${avec('le poney (tête comprise, pattes qui changent à chaque image)')})`,
          true,
        ),
      ],
    ],
  },
];
