/* Bibliothèque « hors combat » (vue de côté, tourné vers la droite) : de quoi animer les personnages dans
   des jeux de plateforme, d'aventure, de sport ou des scènes : se déplacer, ressentir, se dépasser,
   changer de posture, agir avec des objets et avec les autres. Rangée par priorité. */
import { seg, type SheetSpec } from './anim-types';

export const life = (spec: Omit<SheetSpec, 'family' | 'view'>): SheetSpec => ({
  ...spec,
  family: 'vie',
  view: 'cote',
});

export const LIFE_SHEETS: readonly SheetSpec[] = [
  // ---------- priorité 1 : l'indispensable ----------
  life({
    id: 'vie_base',
    label: 'Repos, marche, course',
    priority: 1,
    use: 'Le minimum pour un personnage vivant dans n’importe quel jeu.',
    rows: [
      [
        seg(
          'repos',
          'Repos',
          6,
          6,
          'debout détendu, bras le long du corps : il respire, cligne des yeux, se balance très légèrement ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'marche',
          'Marche',
          8,
          10,
          'cycle de marche décontractée complet, bras qui balancent naturellement',
          true,
        ),
      ],
      [
        seg(
          'course',
          'Course',
          8,
          14,
          'cycle de course complet, dynamique, buste penché en avant, bras pliés qui pompent',
          true,
        ),
      ],
    ],
  }),
  life({
    id: 'vie_emotions',
    label: 'Émotions : joie, tristesse, colère',
    priority: 1,
    use: 'Réagir à un événement (réussite, échec, injustice) dans une scène ou un menu.',
    rows: [
      [
        seg(
          'joie',
          'Joie',
          6,
          10,
          'il sourit grand, saute sur place deux fois, les poings serrés de bonheur',
        ),
      ],
      [
        seg(
          'tristesse',
          'Tristesse',
          6,
          6,
          'épaules tombantes, tête basse, il essuie une larme du revers de la main en reniflant ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'colere',
          'Colère',
          6,
          10,
          'sourcils froncés, il serre les poings, tape du pied deux fois, visage rouge de rage',
        ),
      ],
    ],
  }),
  life({
    id: 'vie_postures',
    label: "S'asseoir, se relever, s'allonger",
    priority: 1,
    use: 'Passer d’une posture à l’autre : au sol, au repos, endormi.',
    rows: [
      [
        seg(
          's_asseoir',
          "S'asseoir",
          5,
          8,
          'debout, il plie les genoux et s’assoit par terre en tailleur, une main au sol pour se poser',
        ),
        seg(
          'assis',
          'Assis',
          3,
          4,
          'assis en tailleur, il respire calmement ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'se_lever',
          'Se lever',
          5,
          8,
          'assis en tailleur, il pose une main au sol, se met sur un genou, puis se relève debout',
        ),
      ],
      [
        seg(
          's_allonger',
          "S'allonger",
          5,
          8,
          'debout, il s’agenouille puis s’allonge sur le dos, mains derrière la tête',
        ),
        seg(
          'dormir',
          'Dormir',
          3,
          3,
          'allongé sur le dos, yeux fermés, la poitrine monte et descend lentement ; la dernière image rejoint la première',
          true,
        ),
      ],
    ],
  }),
  // ---------- priorité 2 : utile ----------
  life({
    id: 'vie_sauts',
    label: 'Sauts et réception',
    priority: 2,
    use: 'Jeux de plateforme : sauter, sauter loin, se réceptionner d’une grande hauteur.',
    rows: [
      [
        seg(
          'saut',
          'Saut',
          8,
          12,
          "saut sur place : il fléchit, s'élance bras levés, monte, culmine genoux repliés, redescend et se réceptionne (il monte et descend réellement dans l'image)",
        ),
      ],
      [
        seg(
          'saut_long',
          'Saut en longueur',
          8,
          12,
          "saut en longueur avec élan : impulsion sur une jambe, grand écart des jambes dans les airs, bras vers l'avant, réception les deux pieds joints",
        ),
      ],
      [
        seg(
          'reception',
          'Réception lourde',
          6,
          12,
          'il tombe de haut et se réceptionne en s’écrasant : genoux très fléchis, une main au sol, puis se redresse',
        ),
      ],
    ],
  }),
  life({
    id: 'vie_emotions_2',
    label: 'Émotions : peur, surprise, gêne, réflexion, ennui',
    priority: 2,
    use: 'Nuancer les réactions dans les scènes et les dialogues.',
    rows: [
      [
        seg(
          'peur',
          'Peur',
          6,
          10,
          'il recule d’un pas, bras repliés devant lui, il tremble de tout son corps, yeux écarquillés ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg('surprise', 'Surprise', 4, 12, 'il sursaute, bras écartés, bouche grande ouverte, puis se fige'),
        seg(
          'gene',
          'Gêne',
          4,
          6,
          'il se gratte l’arrière de la tête avec un sourire embarrassé, regard qui fuit',
          true,
        ),
      ],
      [
        seg(
          'reflexion',
          'Réflexion',
          4,
          4,
          'une main au menton, l’autre sous le coude, il réfléchit, les yeux levés ; la dernière image rejoint la première',
          true,
        ),
        seg(
          'ennui',
          'Ennui',
          4,
          5,
          'il bâille longuement en s’étirant les bras, puis laisse retomber les épaules',
        ),
      ],
    ],
  }),
  life({
    id: 'vie_celebration',
    label: 'Célébrations',
    priority: 2,
    use: 'Fêter un but, une victoire, un niveau réussi.',
    rows: [
      [
        seg(
          'yes',
          'Yes !',
          6,
          12,
          'il arme le bras, tire le poing vers le bas en criant « yes », genou levé, avec une énergie folle',
        ),
      ],
      [
        seg(
          'danse',
          'Danse de la victoire',
          8,
          10,
          'petite danse de la victoire ridicule et joyeuse : pas chassés, bras qui ondulent ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'triomphe',
          'Triomphe',
          6,
          10,
          'il saute très haut les deux bras en V au-dessus de la tête, retombe et finit sur une pose de champion',
        ),
      ],
    ],
  }),
];
