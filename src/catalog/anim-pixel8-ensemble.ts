/* Look 8 bits : avec les autres et en véhicule. Le personnage interagit avec un autre personnage, toujours
   placé à sa droite et jamais dessiné : le jeu met deux héros face à face (l'un retourné en miroir) et
   leurs gestes se répondent (une main tendue, l'autre qui la serre). Les véhicules ne sont pas dessinés
   non plus : le personnage mime, le jeu pose le vélo, la moto ou la voiture devant ou sous lui. */
import { seg, type SheetSpec } from './anim-types';

const AUTRE = 'l’autre personnage, à sa droite, n’est pas dessiné';
const INVISIBLE = 'le véhicule est invisible : ne le dessine pas, le personnage mime seul';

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
    label: '8 bits : monter en voiture, conduire',
    priority: 2,
    use: 'Entrer dans une voiture, la conduire (vu à travers la vitre), en sortir. Le jeu dessine la voiture.',
    rows: [
      [
        seg(
          'p8_v_monter',
          'Monter en voiture',
          4,
          8,
          `il ouvre une portière, se baisse, glisse une jambe puis le buste et s’assoit sur un siège bas (${INVISIBLE})`,
        ),
        seg(
          'p8_v_conduire',
          'Conduire',
          2,
          4,
          `assis bien droit, les deux mains sur un volant invisible, il le tourne un peu d’un côté puis de l’autre (${INVISIBLE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_klaxon',
          'Klaxonner',
          2,
          8,
          `assis, il frappe le centre du volant du plat de la main, la bouche ouverte (${INVISIBLE})`,
        ),
        seg(
          'p8_v_secoue',
          'Route qui secoue',
          2,
          10,
          `assis, les mains au volant, il est secoué de haut en bas, les cheveux qui rebondissent (${INVISIBLE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_descendre',
          'Descendre de voiture',
          4,
          8,
          `assis, il pivote, pose un pied dehors, se relève et referme la portière derrière lui (${INVISIBLE})`,
        ),
      ],
    ],
  },
  {
    id: 'p8_deux_roues',
    label: '8 bits : vélo, moto, chute',
    priority: 2,
    use: 'Rouler à vélo ou à moto, et tomber. Le jeu dessine le deux-roues sous le personnage.',
    rows: [
      [
        seg(
          'p8_v_velo',
          'Pédaler',
          4,
          8,
          `assis, le buste penché en avant, les mains sur un guidon, ses jambes font un tour de pédale complet (${INVISIBLE})`,
          true,
        ),
        seg(
          'p8_v_danseuse',
          'En danseuse',
          2,
          8,
          `debout sur les pédales, il se balance de gauche à droite en appuyant fort (${INVISIBLE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_moto',
          'Moto',
          2,
          10,
          `assis, très penché en avant, les bras tendus sur le guidon, il vibre légèrement (${INVISIBLE})`,
          true,
        ),
        seg(
          'p8_v_wheelie',
          'Cabrer',
          2,
          6,
          `assis, il se penche en arrière, les bras tendus, comme quand la roue avant se lève (${INVISIBLE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_chute',
          'Passer par-dessus le guidon',
          4,
          10,
          `assis, il est projeté en avant, fait un vol plané les bras en avant et atterrit à plat ventre (${INVISIBLE})`,
        ),
      ],
    ],
  },
  {
    id: 'p8_glisse',
    label: '8 bits : skate, trottinette, surf, cheval',
    priority: 3,
    use: 'Les autres façons de rouler ou de glisser. Planche, trottinette et monture sont dessinées par le jeu.',
    rows: [
      [
        seg(
          'p8_v_skate',
          'Skate',
          2,
          6,
          `debout de profil, genoux fléchis, bras écartés, il glisse sur une planche invisible (${INVISIBLE})`,
          true,
        ),
        seg(
          'p8_v_trottinette',
          'Trottinette',
          4,
          8,
          `un pied posé, les mains sur un guidon haut, il pousse au sol avec l’autre pied (${INVISIBLE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_surf',
          'Surf',
          2,
          4,
          `debout, jambes écartées et fléchies, bras ouverts, il se penche d’avant en arrière pour garder l’équilibre (${INVISIBLE})`,
          true,
        ),
        seg(
          'p8_v_luge',
          'Luge',
          2,
          6,
          `assis, les jambes tendues devant lui, il tient une corde à deux mains, les cheveux au vent (${INVISIBLE})`,
          true,
        ),
      ],
      [
        seg(
          'p8_v_cheval',
          'Galoper à cheval',
          4,
          10,
          `assis à califourchon sur une monture invisible, une main aux rênes, il rebondit au rythme du galop (${INVISIBLE})`,
          true,
        ),
      ],
    ],
  },
];
