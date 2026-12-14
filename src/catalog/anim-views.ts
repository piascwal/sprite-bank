/* Planches pour d'autres genres de jeux, avec d'autres points de vue : RPG, action-aventure façon
   « zelda-like », isométrique, vue du dessus. Une ligne par direction : la gauche s'obtient en retournant
   la droite (miroir), ce qui fait tenir les 4 directions en 3 lignes. */
import { seg, type SheetSegment, type SheetSpec, type SheetView } from './anim-types';

/** Comment cadrer le personnage pour chaque point de vue (rappelé dans le prompt). */
export const VIEW_TEXT: Record<SheetView, string> = {
  cote: 'vu de côté (profil 3/4), tourné vers la DROITE, comme dans un jeu de combat ou de plateforme',
  rpg: 'vue de RPG en plongée légère (caméra au-dessus et devant lui, à environ 30°), comme dans les RPG 16 bits : on voit le dessus de la tête et tout le corps',
  zelda:
    "vue d'action-aventure de dessus légèrement inclinée (caméra haute, à environ 45°), comme dans un jeu d'aventure 16 bits : corps entier visible, tête bien lisible",
  iso: 'vue isométrique (caméra en plongée à environ 30°, axes du sol en diagonale), comme dans un jeu de stratégie ou de gestion isométrique : le personnage est TOUJOURS orienté en diagonale, jamais de profil strict ni de face ou de dos stricts, même au repos',
  dessus:
    "vue strictement de dessus, comme filmé par un drone à la verticale au-dessus de sa tête : on voit surtout le SOMMET DE LA TÊTE et les épaules, les bras et le bout des pieds dépassent ; on ne voit PAS son visage ni son corps de profil ; il est orienté vers la DROITE de l'image (le jeu le fait pivoter pour les autres directions)",
};

/** Directions, dans l'ordre des lignes. */
const DOWN = 'vers le BAS (de face, il vient vers la caméra)';
const UP = 'vers le HAUT (de dos, il s’éloigne)';
const RIGHT = 'vers la DROITE (de profil ; la gauche sera obtenue en miroir)';
const SE =
  'en DIAGONALE vers le BAS-DROITE (trois quarts face : on voit son visage et son flanc, il regarde vers le coin bas-droit de l’image ; PAS de profil, PAS de face)';
const NE =
  'en DIAGONALE vers le HAUT-DROITE (trois quarts dos : on voit son dos et un peu sa joue, il regarde vers le coin haut-droit de l’image ; PAS de dos strict, PAS de profil)';

/** Le même mouvement dans plusieurs directions : une ligne chacune. */
function directions(
  anim: string,
  label: string,
  frames: number,
  fps: number,
  desc: string,
  dirs: string[],
  loop = false,
): SheetSegment[][] {
  return dirs.map((dir, i) => [
    seg(
      `${anim}_${['bas', 'haut', 'droite'][i] ?? i}`,
      `${label} ${dir.split(' (')[0]}`,
      frames,
      fps,
      `${desc}, orienté ${dir}`,
      loop,
    ),
  ]);
}

const view = (view: SheetView, spec: Omit<SheetSpec, 'family' | 'view'>): SheetSpec => ({
  ...spec,
  family: 'vue',
  view,
});

const ATTACK =
  'son attaque principale : un coup de poing ou de pied rapide et ample (ou un coup de son accessoire s’il en porte un), élan, frappe, retour';

export const VIEW_SHEETS: readonly SheetSpec[] = [
  view('rpg', {
    id: 'rpg_marche',
    label: 'RPG : marche 4 directions',
    priority: 1,
    use: 'Se déplacer sur la carte d’un RPG.',
    rows: directions(
      'marche',
      'Marche',
      6,
      8,
      'cycle de marche complet, bras qui balancent',
      [DOWN, UP, RIGHT],
      true,
    ),
  }),
  view('rpg', {
    id: 'rpg_actions',
    label: 'RPG : repos, dialogue et objets',
    priority: 2,
    use: 'Attendre, parler à un PNJ, ramasser et brandir un objet, gagner, tomber.',
    rows: [
      [
        seg(
          'repos_bas',
          'Repos',
          4,
          5,
          'de face, il respire et cligne des yeux ; la dernière image rejoint la première',
          true,
        ),
        seg('parler_bas', 'Parler', 4, 8, 'de face, il parle en faisant des gestes des mains', true),
      ],
      [
        seg(
          'ramasser_bas',
          'Ramasser',
          4,
          10,
          'de face, il se penche et ramasse quelque chose au sol, puis se redresse',
        ),
        seg(
          'brandir_bas',
          'Brandir',
          4,
          8,
          'de face, il lève à deux mains au-dessus de sa tête un objet trouvé (un petit coffret), fier',
        ),
      ],
      [
        seg('victoire_bas', 'Victoire', 4, 8, 'de face, il saute de joie, le poing levé'),
        seg('ko_bas', 'KO', 4, 8, 'de face, il vacille et tombe à genoux, puis à plat ventre'),
      ],
    ],
  }),
  view('zelda', {
    id: 'zelda_marche',
    label: 'Aventure : course 4 directions',
    priority: 1,
    use: 'Se déplacer dans un jeu d’action-aventure vu de dessus.',
    rows: directions('course', 'Course', 8, 12, 'course dynamique, cycle complet', [DOWN, UP, RIGHT], true),
  }),
  view('zelda', {
    id: 'zelda_attaque',
    label: 'Aventure : attaque 4 directions',
    priority: 1,
    use: 'Frapper les ennemis dans les quatre directions.',
    rows: directions('attaque', 'Attaque', 6, 15, ATTACK, [DOWN, UP, RIGHT]),
  }),
  view('zelda', {
    id: 'zelda_actions',
    label: 'Aventure : roulade, porter, lancer, touché',
    priority: 2,
    use: 'Esquiver, soulever et lancer un objet (pot, caillou), encaisser.',
    rows: [
      [
        seg('roulade_bas', 'Roulade', 5, 14, 'roulade avant en boule vers le BAS (de face), puis se relève'),
        seg(
          'roulade_droite',
          'Roulade de profil',
          5,
          14,
          'roulade avant en boule vers la DROITE (de profil), puis se relève',
        ),
      ],
      [
        seg(
          'porter_bas',
          'Porter',
          4,
          8,
          'de face, il marche en portant un gros pot au-dessus de sa tête à deux mains',
          true,
        ),
        seg(
          'lancer_bas',
          'Lancer',
          4,
          12,
          'de face, il lance le pot devant lui à deux mains, puis revient au repos',
        ),
      ],
      [
        seg('touche_bas', 'Touché', 3, 12, 'de face, il recule sous un choc en grimaçant'),
        seg('ko_bas', 'KO', 5, 10, 'de face, il tourne sur lui-même, sonné, et s’effondre'),
      ],
    ],
  }),
  view('iso', {
    id: 'iso_marche',
    label: 'Isométrique : repos et marche',
    priority: 1,
    use: 'Se déplacer sur une carte isométrique (les deux autres diagonales en miroir).',
    rows: [
      [
        seg('repos_se', 'Repos bas-droite', 4, 5, `au repos, il respire, orienté ${SE}`, true),
        seg('repos_ne', 'Repos haut-droite', 4, 5, `au repos, il respire, orienté ${NE}`, true),
      ],
      [seg('marche_se', 'Marche bas-droite', 8, 10, `cycle de marche complet, orienté ${SE}`, true)],
      [seg('marche_ne', 'Marche haut-droite', 8, 10, `cycle de marche complet, orienté ${NE}`, true)],
    ],
  }),
  view('iso', {
    id: 'iso_actions',
    label: 'Isométrique : attaque, touché, KO',
    priority: 2,
    use: 'Combattre sur une carte isométrique.',
    rows: [
      [seg('attaque_se', 'Attaque bas-droite', 6, 14, `${ATTACK}, orienté ${SE}`)],
      [seg('attaque_ne', 'Attaque haut-droite', 6, 14, `${ATTACK}, orienté ${NE}`)],
      [
        seg('touche_se', 'Touché', 3, 12, `il recule sous un choc, orienté ${SE}`),
        seg('ko_se', 'KO', 5, 10, `il s'effondre au sol, orienté ${SE}`),
      ],
    ],
  }),
  view('iso', {
    id: 'iso_course',
    label: 'Isométrique : course et gestes',
    priority: 3,
    use: 'Courir, ramasser, fêter une réussite sur une carte isométrique.',
    rows: [
      [
        seg(
          'course_se',
          'Course bas-droite',
          8,
          12,
          `course dynamique, cycle complet, en diagonale vers la caméra (on voit son visage et son torse de trois quarts, pas un profil de course), orienté ${SE}`,
          true,
        ),
      ],
      [seg('course_ne', 'Course haut-droite', 8, 12, `course dynamique, cycle complet, orienté ${NE}`, true)],
      [
        seg(
          'ramasser_se',
          'Ramasser',
          4,
          10,
          `il se penche, ramasse quelque chose et se redresse, orienté ${SE}`,
        ),
        seg('victoire_se', 'Victoire', 4, 8, `il saute de joie le poing levé, orienté ${SE}`),
      ],
    ],
  }),
  view('iso', {
    id: 'iso_capacites',
    label: 'Isométrique : capacités et grand show',
    priority: 2,
    use: 'Les deux capacités et le grand show du héros sur une carte isométrique, sans aucune violence (les effets sont dessinés à part).',
    rows: [
      [
        seg(
          'capacite_1_se',
          'Capacité 1',
          6,
          14,
          `son geste signature, joyeux et sans violence : il lance à deux mains une gerbe de confettis (ou de bulles, de notes de musique, de flocons selon son style) loin devant lui ; élan marqué, lancer bien lisible, retour au repos ; aucun coup, aucune arme, orienté ${SE}`,
        ),
      ],
      [
        seg(
          'capacite_2_se',
          'Capacité 2',
          6,
          14,
          `il fait un pas de danse en tournant sur lui-même, les bras ouverts, comme pour entraîner tout le monde autour à danser, puis revient au repos ; aucun coup, orienté ${SE}`,
        ),
      ],
      [
        seg(
          'ultime_se',
          'Grand show',
          8,
          12,
          `son grand show : il se concentre, bondit haut en levant les bras, retombe en lançant un feu d'artifice de confettis à deux mains, puis prend une pose fière de star ; aucun coup, orienté ${SE}`,
        ),
      ],
    ],
  }),
  view('iso', {
    id: 'iso_fete',
    label: 'Isométrique : lancer, danse, fatigue',
    priority: 2,
    use: "Jeux sans violence : lancer des confettis au lieu de frapper, danser, et s'asseoir épuisé au lieu d'un KO.",
    rows: [
      [
        seg(
          'lancer_se',
          'Lancer bas-droite',
          6,
          14,
          `il lance une poignée de confettis colorés devant lui, bras levé, l'air joyeux ; aucun coup, orienté ${SE}`,
        ),
      ],
      [
        seg(
          'lancer_ne',
          'Lancer haut-droite',
          6,
          14,
          `il lance une poignée de confettis colorés devant lui, bras levé, orienté ${NE}`,
        ),
      ],
      [
        seg(
          'chahute_se',
          'Chahuté',
          3,
          12,
          `il est surpris par une pluie de confettis et se protège en riant, orienté ${SE}`,
        ),
        seg(
          'fatigue_se',
          'Épuisé',
          5,
          10,
          `épuisé d'avoir trop fait la fête, il s'assoit par terre puis s'endort, orienté ${SE}`,
        ),
      ],
    ],
  }),
  view('dessus', {
    id: 'dessus_base',
    label: 'Vue du dessus : repos, marche, course',
    priority: 1,
    use: 'Jeux vus de dessus (course, action, tir) : le jeu fait pivoter le sprite.',
    rows: [
      [
        seg('repos', 'Repos', 4, 5, 'immobile, les épaules montent et descendent doucement', true),
        seg(
          'attaque',
          'Attaque',
          4,
          14,
          'un coup de poing rapide vers la droite, bras qui se tend puis revient',
        ),
      ],
      [
        seg(
          'marche',
          'Marche',
          8,
          10,
          'cycle de marche vers la droite : pieds qui avancent en alternance, bras qui balancent',
          true,
        ),
      ],
      [
        seg(
          'course',
          'Course',
          8,
          14,
          'cycle de course vers la droite : grandes enjambées, bras qui pompent',
          true,
        ),
      ],
    ],
  }),
  view('dessus', {
    id: 'dessus_actions',
    label: 'Vue du dessus : esquive, touché, KO',
    priority: 2,
    use: 'Esquiver, encaisser et tomber, vu de dessus.',
    rows: [
      [seg('esquive', 'Esquive', 6, 14, 'roulade rapide vers la droite, en boule, puis se relève')],
      [
        seg('touche', 'Touché', 3, 12, 'il est repoussé en arrière, bras écartés'),
        seg('ko', 'KO', 5, 10, 'il s’effondre et finit allongé sur le dos, bras en croix'),
      ],
    ],
  }),
];
