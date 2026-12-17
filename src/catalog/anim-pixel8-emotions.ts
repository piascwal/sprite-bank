/* Look 8 bits : la vie intérieure du personnage. Émotions, humeurs, petits gestes d'attente, dialogue et
   sommeil, pour qu'un jeu même très simple donne l'impression que le personnage existe vraiment.
   Comme sur les consoles 8 bits, une émotion se lit d'abord à la posture, puis à un petit symbole
   au-dessus de la tête (cœur, goutte de sueur, point d'exclamation…). Vue de côté, tourné vers la droite. */
import { seg, type SheetSpec } from './anim-types';

/** Symboles 8 bits permis au-dessus de la tête (les seuls effets de ces planches). */
const SYMBOLES =
  'petits symboles en pixel art 8 bits flottant juste au-dessus ou à côté de la tête, de la même palette réduite et du même contour noir que le personnage : ceux cités dans la description de chaque mouvement, et rien d’autre';

export const PIXEL8_EMOTION_SHEETS: readonly Omit<SheetSpec, 'family' | 'view'>[] = [
  {
    id: 'p8_emotions',
    label: '8 bits : joie, tristesse, colère, peur',
    priority: 2,
    use: 'Les quatre émotions de base, pour réagir à tout ce qui arrive (dialogue, réussite, échec, danger).',
    effects: SYMBOLES,
    rows: [
      [
        seg('p8_joie', 'Joie', 3, 6, 'grand sourire, il sautille sur place, les poings serrés de joie', true),
        seg(
          'p8_tristesse',
          'Tristesse',
          2,
          3,
          'épaules tombantes, tête baissée, il soupire ; une petite larme bleue coule sur sa joue',
          true,
        ),
      ],
      [
        seg(
          'p8_colere',
          'Colère',
          3,
          8,
          'sourcils froncés, poings serrés, il trépigne ; un petit nuage de fumée noire au-dessus de la tête',
          true,
        ),
        seg(
          'p8_peur',
          'Peur',
          2,
          10,
          'recroquevillé, les mains devant le visage, il tremble ; des gouttes de sueur volent autour de sa tête',
          true,
        ),
      ],
      [
        seg(
          'p8_surprise',
          'Surprise',
          2,
          6,
          'il sursaute, les yeux grands ouverts, les bras écartés ; un point d’exclamation au-dessus de la tête',
        ),
        seg(
          'p8_rire',
          'Rire',
          2,
          6,
          'il se tient le ventre et se plie de rire, la bouche grande ouverte',
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_emotions_2',
    label: '8 bits : amour, gêne, ennui, fierté',
    priority: 3,
    use: 'Les émotions plus fines, celles qui donnent une personnalité : tomber amoureux, rougir, s’ennuyer, crâner.',
    effects: SYMBOLES,
    rows: [
      [
        seg(
          'p8_amour',
          'Amour',
          2,
          4,
          'les mains jointes sous le menton, il se balance, rêveur ; un petit cœur rouge flotte au-dessus de la tête',
          true,
        ),
        seg(
          'p8_gene',
          'Gêne',
          2,
          4,
          'il se gratte la nuque, regard fuyant, les joues rouges ; une goutte de sueur sur la tempe',
          true,
        ),
      ],
      [
        seg(
          'p8_ennui',
          'Ennui',
          3,
          3,
          'les bras ballants, il soupire longuement, les paupières mi-closes, et se balance d’un pied sur l’autre',
          true,
        ),
        seg('p8_fierte', 'Fierté', 2, 4, 'torse bombé, poings sur les hanches, menton levé, il crâne', true),
      ],
      [
        seg(
          'p8_degout',
          'Dégoût',
          2,
          6,
          'il recule le buste, tire la langue et se pince le nez, une petite spirale verte à côté de la tête',
        ),
        seg(
          'p8_reflexion',
          'Réflexion',
          2,
          3,
          'une main sous le menton, il regarde en l’air et tapote du pied ; un point d’interrogation au-dessus de la tête',
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_humeurs',
    label: '8 bits : pleurer, bouder, rage, panique',
    priority: 3,
    use: 'Les émotions poussées à fond, façon dessin animé : les grands moments d’une histoire.',
    effects: SYMBOLES,
    rows: [
      [
        seg(
          'p8_pleurs',
          'Pleurer',
          2,
          6,
          'il pleure à chaudes larmes, deux petits jets de larmes bleues jaillissent de ses yeux',
          true,
        ),
        seg(
          'p8_bouder',
          'Bouder',
          2,
          3,
          'bras croisés, il tourne la tête vers le haut, les joues gonflées, et tape du pied',
          true,
        ),
      ],
      [
        seg(
          'p8_rage',
          'Rage',
          3,
          10,
          'tout rouge, il saute sur place en agitant les poings vers le ciel ; de petites flammes au-dessus de la tête',
          true,
        ),
        seg(
          'p8_panique',
          'Panique',
          4,
          12,
          'les bras en l’air, il court sur place à toute vitesse sans avancer ; des gouttes de sueur volent',
          true,
        ),
      ],
      [
        seg(
          'p8_soulagement',
          'Soulagement',
          3,
          6,
          'il s’essuie le front du revers de la main, souffle un grand coup et ses épaules se relâchent',
        ),
        seg(
          'p8_impatience',
          'Impatience',
          2,
          6,
          'bras croisés, il tapote du pied et regarde son poignet comme une montre',
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_attente',
    label: '8 bits : attendre, regarder, s’étirer',
    priority: 2,
    use: 'Les petits gestes quand le joueur ne touche à rien : le personnage vit tout seul.',
    rows: [
      [
        seg(
          'p8_regarde_autour',
          'Regarder autour',
          4,
          4,
          'debout, il regarde à droite, lève les yeux, regarde par-dessus son épaule, puis revient devant',
          true,
        ),
        seg('p8_gratte_tete', 'Se gratter la tête', 2, 6, 'il se gratte le haut de la tête, perplexe', true),
      ],
      [
        seg(
          'p8_etirement',
          'S’étirer',
          3,
          4,
          'il lève les deux bras au-dessus de la tête, s’étire de tout son long sur la pointe des pieds, puis relâche',
        ),
        seg(
          'p8_regard_joueur',
          'Regarder le joueur',
          2,
          4,
          'il se tourne de face vers nous, nous regarde et hausse les sourcils, puis revient de profil',
        ),
      ],
      [
        seg(
          'p8_essouffle',
          'Essoufflé',
          2,
          6,
          'penché en avant, les mains sur les genoux, il reprend son souffle, le dos qui monte et descend',
          true,
        ),
        seg(
          'p8_frissonne',
          'Avoir froid',
          2,
          10,
          'il se frotte les bras, les épaules remontées, et grelotte sur place',
          true,
        ),
      ],
    ],
  },
  {
    id: 'p8_dialogue',
    label: '8 bits : parler, oui, non, saluer',
    priority: 2,
    use: 'Les gestes d’une conversation avec un autre personnage.',
    rows: [
      [
        seg(
          'p8_parle',
          'Parler',
          2,
          6,
          'il parle en faisant un geste de la main, la bouche qui s’ouvre et se ferme',
          true,
        ),
        seg('p8_salut', 'Saluer', 2, 6, 'il lève la main et l’agite pour dire bonjour', true),
      ],
      [
        seg('p8_oui', 'Oui', 2, 6, 'il hoche franchement la tête de haut en bas'),
        seg('p8_non', 'Non', 2, 6, 'il secoue la tête de gauche à droite, une main levée'),
      ],
      [
        seg(
          'p8_hausse_epaules',
          'Hausser les épaules',
          2,
          4,
          'paumes vers le ciel, il hausse les épaules : « je ne sais pas »',
        ),
        seg('p8_montre', 'Montrer', 2, 6, 'il tend le bras et pointe du doigt vers la droite, au loin'),
      ],
    ],
  },
  {
    id: 'p8_sommeil',
    label: '8 bits : bâiller, s’asseoir, dormir',
    priority: 2,
    use: 'Se poser et dormir : la nuit, une pause, un personnage laissé de côté trop longtemps.',
    effects:
      'seulement trois petits Z en pixel art 8 bits, de plus en plus grands, qui montent au-dessus de sa tête quand il dort (même palette et même contour noir que lui)',
    rows: [
      [
        seg(
          'p8_baille',
          'Bâiller',
          3,
          4,
          'il ouvre grand la bouche en bâillant, une main devant, les yeux plissés, puis se frotte un œil',
        ),
        seg(
          'p8_assis',
          'Assis par terre',
          2,
          2,
          'assis par terre, les jambes croisées, il respire tranquillement',
          true,
        ),
      ],
      [
        seg(
          'p8_endormir',
          'S’endormir',
          3,
          4,
          'debout, sa tête tombe en avant, il se rattrape une fois, puis s’allonge au sol sur le dos',
        ),
        seg(
          'p8_dort',
          'Dormir',
          2,
          2,
          'allongé sur le dos au sol, les yeux fermés, le ventre monte et descend ; les Z montent au-dessus de sa tête',
          true,
        ),
      ],
      [
        seg(
          'p8_reveil',
          'Se réveiller',
          4,
          6,
          'allongé, il ouvre les yeux, se redresse assis, se frotte les yeux, puis se relève debout',
        ),
      ],
    ],
  },
];
