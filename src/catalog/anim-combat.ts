/* Planches de combat communes à tous les personnages (vue de côté, tourné vers la droite) : garde,
   déplacements, coups normaux, défense. Les combos sont dans anim-combos.ts, les coups propres à un style
   dans anim-style.ts. */
import { seg, type SheetSpec } from './anim-types';

export const side = (
  spec: Omit<SheetSpec, 'family' | 'view'>,
  family: 'combat' | 'combo' = 'combat',
): SheetSpec => ({
  ...spec,
  family,
  view: 'cote',
});

export const COMBAT_SHEETS: readonly SheetSpec[] = [
  side({
    id: 'combat_garde',
    label: 'Garde et marche',
    priority: 1,
    use: 'La base de tout jeu de combat : la garde qui respire et les pas en avant et en arrière.',
    rows: [
      [
        seg(
          'garde',
          'Garde',
          6,
          8,
          'en garde de combat, poings levés, jambes fléchies : il respire, le buste monte et descend légèrement, les épaules roulent un peu, les pieds ne bougent pas ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'marche_avant',
          'Marche avant',
          8,
          10,
          'avance en garde, poings levés : un cycle de pas complet (jambe avant qui avance, passage des jambes, jambe arrière qui suit), le buste reste droit et à la même hauteur',
          true,
        ),
      ],
      [
        seg(
          'marche_arriere',
          'Marche arrière',
          8,
          10,
          'recule à reculons en garde, toujours tourné vers la DROITE, poings levés : c’est le pied ARRIÈRE (le gauche dans l’image) qui part en premier vers la gauche, puis le pied avant le rejoint ; un cycle de pas complet, prudent, le poids sur la jambe arrière (ce n’est PAS une marche avant)',
          true,
        ),
      ],
    ],
  }),
  side({
    id: 'combat_poings',
    label: 'Coups de poing',
    priority: 1,
    use: 'Poing léger (A), poing fort (B), marteau qui casse la garde basse (→ + B) et uppercut lanceur (↓ + B).',
    rows: [
      [
        seg(
          'poing_leger',
          'Poing léger',
          4,
          16,
          'direct rapide : armé court, bras avant tendu droit devant, retour en garde',
        ),
        seg(
          'poing_fort',
          'Poing fort',
          5,
          14,
          'gros direct du bras arrière : épaule armée en arrière, rotation des hanches, bras tendu loin devant avec le buste engagé, retour en garde',
        ),
      ],
      [
        seg(
          'marteau',
          'Marteau',
          7,
          12,
          "coup de marteau de haut en bas : il lève le poing au-dessus de la tête en se grandissant, puis l'abat devant lui en se penchant, et revient en garde",
        ),
      ],
      [
        seg(
          'uppercut',
          'Uppercut lanceur',
          7,
          14,
          "uppercut : il plonge accroupi, se détend d'un coup jambes tendues, le poing monte à la verticale très haut au-dessus de la tête (les pieds quittent presque le sol), puis il retombe en garde",
        ),
      ],
    ],
  }),
  side({
    id: 'combat_pieds',
    label: 'Coups de pied',
    priority: 1,
    use: 'Pied léger (C), pied fort (D), balayette (↓ + D) et les deux coups de pied sautés.',
    rows: [
      [
        seg(
          'pied_leger',
          'Pied léger',
          4,
          16,
          'coup de pied bas et rapide : genou levé, jambe avant fouettée à hauteur de taille, retour en garde',
        ),
        seg(
          'pied_fort',
          'Pied fort',
          5,
          13,
          'grand coup de pied circulaire à hauteur de tête : pivot sur la jambe d’appui, jambe tendue haute, buste penché en arrière, retour en garde',
        ),
      ],
      [
        seg(
          'balayette',
          'Balayette',
          7,
          13,
          "balayette : il s'accroupit, pivote au ras du sol jambe tendue qui fauche devant lui (une main posée au sol), puis se remet accroupi en garde ; il reste accroupi jusqu'à la dernière image, sans se relever",
        ),
      ],
      [
        seg(
          'pied_saute',
          'Pied sauté',
          4,
          14,
          "en l'air (aucun sol) : genoux repliés, puis jambe avant tendue vers le bas et l'avant, puis jambes repliées",
        ),
        seg(
          'pied_saute_fort',
          'Pied sauté fort',
          4,
          12,
          "en l'air (aucun sol) : grand coup de pied tendu à l'horizontale VERS L'AVANT (vers la droite, du côté où il regarde ; le buste s'incline un peu en arrière pour l'équilibre), puis jambes repliées",
        ),
      ],
    ],
  }),
  side({
    id: 'combat_accroupi',
    label: 'Accroupi et poings sautés',
    priority: 1,
    use: 'Se baisser, la garde basse, les coups accroupis (↓ + A, ↓ + C) et les poings sautés.',
    rows: [
      [
        seg(
          'accroupir',
          "S'accroupir",
          3,
          14,
          'passe de la garde debout à la garde accroupie : genoux qui plient, squat complet, poings devant le visage',
        ),
        seg(
          'garde_basse',
          'Garde accroupie',
          4,
          8,
          'accroupi en garde, il respire, le buste bouge à peine',
          true,
        ),
      ],
      [
        seg(
          'poing_accroupi',
          'Poing accroupi',
          4,
          16,
          "accroupi : direct rapide droit devant à hauteur de hanche d'un adversaire, retour en garde basse",
        ),
        seg(
          'pied_bas',
          'Pied bas',
          4,
          16,
          'accroupi : petit coup de pied au ras du sol, jambe avant tendue, retour en garde basse',
        ),
      ],
      [
        seg(
          'poing_saute',
          'Poing sauté',
          4,
          14,
          "en l'air (aucun sol), jambes repliées : poing tendu vers le bas et l'avant, puis retour",
        ),
        seg(
          'poing_saute_fort',
          'Poing sauté fort',
          4,
          12,
          "en l'air (aucun sol) : gros coup de poing qui s'abat vers le bas, buste penché en avant, puis retour",
        ),
      ],
    ],
  }),
  side({
    id: 'combat_sauts',
    label: 'Sauts et ruées',
    priority: 2,
    use: 'Saut vertical, saut en avant, ruées avant et arrière (double tap).',
    rows: [
      [
        seg(
          'saut',
          'Saut vertical',
          8,
          12,
          "saut sur place : il fléchit, s'élance, monte genoux repliés, culmine, redescend et se réceptionne en fléchissant, puis revient en garde (il monte et descend réellement dans l'image)",
        ),
      ],
      [
        seg(
          'saut_avant',
          'Saut en avant',
          8,
          12,
          "saut vers l'avant avec une roulade en boule dans les airs (salto avant groupé), puis réception en garde",
        ),
      ],
      [
        seg(
          'ruee_avant',
          'Ruée avant',
          4,
          14,
          "petit bond rapide vers l'avant, buste penché, poings levés, réception en garde",
        ),
        seg(
          'ruee_arriere',
          'Ruée arrière',
          4,
          14,
          'petit bond rapide en arrière, toujours tourné vers la droite, réception en garde',
        ),
      ],
    ],
  }),
  side({
    id: 'combat_defense',
    label: 'Parades et coups reçus',
    priority: 1,
    use: 'Parer debout ou accroupi, encaisser un coup en haut ou en bas, être projeté et tomber au sol.',
    rows: [
      [
        seg(
          'parade',
          'Parade debout',
          3,
          12,
          'les avant-bras se lèvent devant le visage pour bloquer, il recule légèrement sous le choc, puis revient',
        ),
        seg(
          'parade_basse',
          'Parade accroupie',
          3,
          12,
          'accroupi, les avant-bras devant le visage pour bloquer, il glisse un peu en arrière, puis revient',
        ),
      ],
      [
        seg(
          'touche_haut',
          'Touché en haut',
          4,
          12,
          'reçoit un coup au visage : tête rejetée en arrière, grimace, il recule, puis revient en garde',
        ),
        seg(
          'touche_bas',
          'Touché au ventre',
          4,
          12,
          'reçoit un coup au ventre : plié en deux, souffle coupé, puis se redresse en garde',
        ),
      ],
      [
        seg(
          'projete',
          'Projeté au sol',
          8,
          12,
          "frappé de plein fouet : il est soulevé en arrière, vole à l'horizontale, retombe sur le dos, rebondit et finit allongé au sol",
        ),
      ],
    ],
  }),
  side({
    id: 'combat_ko',
    label: 'Relevé, étourdi et KO',
    priority: 2,
    use: 'Se relever après une chute, tituber étourdi, s’effondrer au KO.',
    rows: [
      [
        seg(
          'relever',
          'Se relever',
          7,
          10,
          'allongé sur le dos au sol, il roule sur le côté, pose un genou, se relève et revient en garde',
        ),
      ],
      [
        seg(
          'etourdi',
          'Étourdi',
          6,
          8,
          'garde baissée, il titube sur place, la tête dodeline, les yeux dans le vague (sans étoiles ni effet)',
          true,
        ),
      ],
      [
        seg(
          'ko',
          'KO',
          8,
          10,
          'KO : ses jambes lâchent, il tombe à genoux, puis bascule en avant et s’effondre face contre terre, immobile',
        ),
      ],
    ],
  }),
  side({
    id: 'combat_entree',
    label: 'Entrée, victoire et défaite',
    priority: 2,
    use: 'Avant le combat, pour le vainqueur et pour le perdant.',
    rows: [
      [
        seg(
          'entree',
          'Entrée en scène',
          8,
          10,
          'il entre détendu, fait craquer sa nuque et ses poings, fixe l’adversaire avec un sourire de défi, puis se met en garde',
        ),
      ],
      [
        seg(
          'victoire',
          'Victoire',
          8,
          10,
          'pose de victoire à sa façon : il saute de joie, lève le poing au ciel, puis finit sur une pose fière et sûre de lui',
        ),
      ],
      [
        seg(
          'defaite',
          'Défaite',
          6,
          8,
          'il tombe à genoux, épuisé, frappe le sol du poing, tête baissée, déçu',
        ),
      ],
    ],
  }),
];
