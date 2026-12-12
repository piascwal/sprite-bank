/* Suite de la bibliothèque hors combat : effort, dépassement, postures, objets, relations, et les bonus. */
import { life } from './anim-life';
import { seg, type SheetSpec } from './anim-types';

export const LIFE_SHEETS_2: readonly SheetSpec[] = [
  life({
    id: 'vie_effort',
    label: 'Effort : pousser, tirer, soulever',
    priority: 2,
    use: 'Déplacer une caisse, tirer une corde, soulever une charge.',
    rows: [
      [
        seg(
          'pousser',
          'Pousser',
          6,
          8,
          'penché en avant, les deux mains contre un objet invisible, il pousse de toutes ses forces en avançant à petits pas',
          true,
        ),
      ],
      [
        seg(
          'tirer',
          'Tirer',
          6,
          8,
          'penché en arrière, les deux mains serrées sur une corde invisible, il tire en reculant à petits pas',
          true,
        ),
      ],
      [
        seg(
          'soulever',
          'Soulever',
          8,
          8,
          "il s'accroupit, saisit une lourde charge invisible, la soulève en grimaçant, jambes qui tremblent, jusqu'au-dessus de sa tête",
        ),
      ],
    ],
  }),
  life({
    id: 'vie_depassement',
    label: 'Dépassement de soi',
    priority: 2,
    use: 'Épuisé, il se relève et va au bout : fins de course, moments forts d’une histoire.',
    rows: [
      [
        seg(
          'epuise',
          'Épuisé',
          6,
          6,
          'à genoux, les mains au sol, il reprend son souffle, le dos qui se soulève, sueur au front ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg(
          'se_ressaisir',
          'Se ressaisir',
          8,
          8,
          'toujours épuisé, il serre les dents, pose un pied, se relève en luttant, essuie son front et serre le poing, regard déterminé',
        ),
      ],
      [
        seg(
          'sprint_final',
          'Sprint final',
          8,
          14,
          'dernier sprint à fond, visage crispé par l’effort, puis il franchit une ligne invisible en levant les bras en V',
        ),
      ],
    ],
  }),
  life({
    id: 'vie_postures_2',
    label: 'Se relever du sol, chaise, accroupi',
    priority: 2,
    use: 'Les autres changements de posture : au sol, sur une chaise, accroupi.',
    rows: [
      [
        seg(
          'se_relever',
          'Se relever du sol',
          7,
          8,
          'allongé sur le dos, il se redresse sur les coudes, s’assoit, se met sur un genou, puis se relève debout',
        ),
      ],
      [
        seg(
          'accroupi',
          "S'accroupir",
          3,
          10,
          'debout, il s’accroupit complètement, comme pour regarder quelque chose au sol',
        ),
        seg('redresse', 'Se redresser', 3, 10, 'accroupi, il se redresse debout'),
      ],
      [
        seg(
          'chaise_assis',
          "S'asseoir sur une chaise",
          4,
          8,
          "il s’assoit sur une chaise invisible (la chaise n'est pas dessinée), dos droit, mains sur les genoux",
        ),
        seg(
          'chaise_lever',
          'Se lever de la chaise',
          4,
          8,
          'assis sur une chaise invisible, il se lève en prenant appui sur ses genoux',
        ),
      ],
    ],
  }),
  life({
    id: 'vie_objets',
    label: 'Ramasser, porter, lancer',
    priority: 2,
    use: 'Interagir avec un objet (le jeu dessine l’objet par-dessus : les mains restent bien visibles).',
    rows: [
      [
        seg(
          'ramasser',
          'Ramasser',
          5,
          10,
          'il se penche, attrape quelque chose au sol à deux mains et se redresse',
        ),
        seg('poser', 'Poser', 3, 10, 'il se penche et pose délicatement au sol ce qu’il tenait'),
      ],
      [
        seg(
          'porter',
          'Porter',
          6,
          10,
          'il marche en portant devant lui, à deux mains, une caisse invisible (bras pliés devant le ventre)',
          true,
        ),
      ],
      [
        seg(
          'lancer',
          'Lancer',
          6,
          12,
          'il arme le bras en arrière, se penche, lance loin devant lui un objet invisible, puis revient au repos',
        ),
      ],
    ],
  }),
  life({
    id: 'vie_social',
    label: 'Saluer, applaudir, parler, acquiescer',
    priority: 2,
    use: 'Dialogues et scènes avec d’autres personnages.',
    rows: [
      [
        seg('saluer', 'Saluer', 4, 8, 'il lève la main et fait coucou avec un grand sourire', true),
        seg('applaudir', 'Applaudir', 4, 10, 'il applaudit avec enthousiasme', true),
      ],
      [
        seg(
          'parler',
          'Parler',
          6,
          8,
          'il raconte quelque chose en faisant de grands gestes des deux mains, la bouche qui bouge ; la dernière image rejoint la première',
          true,
        ),
      ],
      [
        seg('oui', 'Oui', 4, 8, 'il hoche la tête de haut en bas en souriant'),
        seg('non', 'Non', 4, 8, 'il secoue la tête et agite l’index, l’air désolé'),
      ],
    ],
  }),
  // ---------- priorité 3 : bonus ----------
  life({
    id: 'vie_course_saut_salto',
    label: 'Course, saut et salto arrière',
    priority: 3,
    use: 'Plateforme acrobatique : le modèle de la planche de TOM (déjà générée).',
    rows: [
      [seg('course', 'Course', 8, 14, 'cycle de course complet, dynamique, bras pliés qui pompent', true)],
      [
        seg(
          'saut',
          'Saut',
          8,
          12,
          "saut sur place : il fléchit, s'élance bras levés, monte, redescend et se réceptionne en fléchissant",
        ),
      ],
      [
        seg(
          'salto_arriere',
          'Salto arrière',
          8,
          12,
          "il fléchit, s'élance bras vers le ciel, bascule en arrière, fait un salto complet groupé (tête en bas), puis se réceptionne accroupi",
        ),
      ],
    ],
  }),
  life({
    id: 'vie_acrobaties',
    label: 'Roulade, glissade, échelle',
    priority: 3,
    use: 'Passer sous un obstacle, amortir une chute, grimper.',
    rows: [
      [
        seg(
          'roulade',
          'Roulade avant',
          6,
          14,
          'il plonge en avant, fait une roulade en boule au sol et se relève en courant',
        ),
      ],
      [
        seg(
          'glissade',
          'Glissade',
          6,
          12,
          'en courant, il se laisse glisser au sol sur la hanche, une jambe tendue devant, puis se relève',
        ),
      ],
      [
        seg(
          'echelle',
          'Échelle',
          6,
          8,
          'il grimpe à une échelle invisible, vu de dos : main droite et pied gauche, puis l’inverse ; la dernière image rejoint la première',
          true,
        ),
      ],
    ],
  }),
  life({
    id: 'vie_escalade',
    label: 'Rebord, ramper, nager',
    priority: 3,
    use: 'Plateforme et aventure : s’agripper, se hisser, ramper, nager.',
    rows: [
      [
        seg(
          'suspendu',
          'Suspendu',
          3,
          4,
          'suspendu par les mains à un rebord invisible au-dessus de lui, jambes dans le vide qui se balancent',
          true,
        ),
        seg(
          'se_hisser',
          'Se hisser',
          5,
          10,
          'suspendu à un rebord, il se hisse, passe un genou par-dessus et se relève debout',
        ),
      ],
      [
        seg(
          'ramper',
          'Ramper',
          6,
          8,
          'allongé sur le ventre, il rampe en avançant coude droit puis coude gauche',
          true,
        ),
      ],
      [
        seg(
          'nager',
          'Nager',
          8,
          10,
          'à l’horizontale, il nage le crawl : bras qui tournent, jambes qui battent (pas d’eau dessinée)',
          true,
        ),
      ],
    ],
  }),
  life({
    id: 'vie_repos_variantes',
    label: 'Repos : regarder, s’étirer, s’impatienter',
    priority: 3,
    use: 'Quand le joueur ne touche plus à rien : le personnage s’occupe.',
    rows: [
      [
        seg(
          'regarder',
          'Regarder autour',
          8,
          6,
          'il tourne la tête à gauche, à droite, met la main en visière, puis revient',
        ),
      ],
      [
        seg(
          'etirer',
          'S’étirer',
          8,
          6,
          'il lève les bras au-dessus de la tête, s’étire en bâillant, fait rouler ses épaules',
        ),
      ],
      [
        seg(
          'impatient',
          'Impatient',
          6,
          8,
          'bras croisés, il tape du pied et regarde son poignet ; la dernière image rejoint la première',
          true,
        ),
      ],
    ],
  }),
  life({
    id: 'vie_chutes',
    label: 'Chute, glissade, trébucher',
    priority: 3,
    use: 'Les petits accidents : tomber dans le vide, glisser sur le verglas, trébucher.',
    rows: [
      [
        seg(
          'chute',
          'Chute dans le vide',
          4,
          10,
          'il tombe, bras et jambes qui moulinent, cheveux vers le haut, air paniqué',
          true,
        ),
        seg('atterrir', 'Atterrir', 4, 12, 'il touche le sol, fléchit fort et se redresse'),
      ],
      [
        seg(
          'glisser',
          'Glisser',
          6,
          10,
          'il glisse sur un sol gelé : bras qui moulinent, jambes qui partent, il tombe sur les fesses',
        ),
      ],
      [
        seg(
          'trebucher',
          'Trébucher',
          6,
          10,
          'en marchant, son pied bute, il bascule en avant, se rattrape de justesse et repart, gêné',
        ),
      ],
    ],
  }),
];
