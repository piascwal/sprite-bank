/* Planches propres au style de combat d'un personnage : ses coups spéciaux (d'après les images de gestes
   que le jeu demande à ce style, voir games/<jeu>.json), son combo qui finit par un spécial, son super,
   ses projectiles et son animal de compagnie. Les gestes reprennent la description de leur image fixe
   (special-poses.ts) : l'animation montre la préparation, ce geste, puis le retour en garde. */
import { SPECIAL_POSES, type SpecialSpriteKey } from './special-poses';
import { seg, type SheetSegment, type SheetSpec, type SheetSubject } from './anim-types';
import type { GameStyle } from './types';

type GestureKey = Exclude<SpecialSpriteKey, `pj_${string}`>;

/** Gestes dont le mouvement ne suit pas le schéma « préparation, geste, retour » : décrits en entier. */
const MOVES: Partial<Record<GestureKey, { frames: number; fps: number; desc: string; loop?: boolean }>> = {
  sp_rising_spin: {
    frames: 8,
    fps: 14,
    desc: "il s'accroupit, puis s'élève en tournoyant sur lui-même deux fois, jambe tendue qui fouette vers le haut (aucun sol en l'air), puis redescend",
  },
  sp_pirouette: {
    frames: 8,
    fps: 14,
    desc: "elle avance en enchaînant des pirouettes sur la pointe d'un pied, jambe levée qui fouette, de face, de dos, de face, puis revient en garde",
  },
  sp_pole_spin: {
    frames: 8,
    fps: 12,
    desc: 'elle saisit la barre verticale chromée (qui va du sol au haut de l’image), tourne autour en l’air jambes tendues qui fouettent, puis redescend en garde',
  },
  sp_sway: {
    frames: 8,
    fps: 10,
    desc: "il recule en titubant, se penche très en arrière presque à tomber, se rattrape d'un bras, puis bondit en avant avec un gros coup de poing, expression hilare",
  },
  sp_counter_stance: {
    frames: 6,
    fps: 10,
    desc: 'il passe en garde de contre, main avant ouverte tendue, et la tient en respirant calmement, prêt à riposter ; la dernière image rejoint la première',
    loop: true,
  },
  sp_meditate: {
    frames: 6,
    fps: 6,
    desc: "il s'assoit en tailleur, ferme les yeux et médite en respirant lentement ; la dernière image rejoint la première",
    loop: true,
  },
  sp_levitate: {
    frames: 8,
    fps: 10,
    desc: "en lotus, il s'élève lentement au-dessus du sol (aucun sol visible), plane bras écartés, puis plonge genou en avant sur l'adversaire",
  },
  sp_nonchalant: {
    frames: 8,
    fps: 8,
    desc: "il hausse les épaules, bâille longuement en se grattant la nuque, met les mains dans les poches, l'air totalement blasé, puis revient mollement en garde",
  },
  sp_hockey_fight: {
    frames: 8,
    fps: 12,
    desc: "il jette ses gants et sa crosse, agrippe un maillot invisible d'une main et cogne de l'autre, trois gros coups de poing en rafale",
  },
  sp_body_splash: {
    frames: 8,
    fps: 12,
    desc: "il saute haut, s'étale à l'horizontale ventre vers le bas bras et jambes écartés (aucun sol en l'air), s'écrase au sol, puis se relève",
  },
  sp_grab: {
    frames: 8,
    fps: 12,
    desc: 'il tend les bras pour saisir un adversaire invisible à bras-le-corps, le soulève au-dessus de sa tête, puis le projette derrière lui et revient en garde',
  },
};

const DEFAULT_FRAMES = 7;

/** Le mouvement d'un geste de coup spécial, pour une ligne de planche. */
export function gestureSegment(key: GestureKey): SheetSegment {
  const spec = SPECIAL_POSES[key];
  const own = MOVES[key];
  const anim = key.replace(/^sp_/, '');
  if (own) return seg(anim, spec.label, own.frames, own.fps, own.desc, own.loop);
  return seg(
    anim,
    spec.label,
    DEFAULT_FRAMES,
    12,
    `il prépare le geste (élan, armé), atteint la posture clé suivante et la tient une image : ${spec.desc} ; puis il revient en garde`,
  );
}

const isGesture = (key: string): key is GestureKey =>
  key.startsWith('sp_') && key !== 'sp_win_pet' && key in SPECIAL_POSES;
const isProjectile = (key: string): key is SpecialSpriteKey =>
  key.startsWith('pj_') && !key.startsWith('pj_pet_') && key in SPECIAL_POSES;

/** Découpe une liste en paquets de `size`. */
const chunks = <T>(list: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

const style = (spec: Omit<SheetSpec, 'family' | 'view'>): SheetSpec => ({
  ...spec,
  family: 'style',
  view: 'cote',
});

function specialSheets(label: string, gestures: GestureKey[]): SheetSpec[] {
  return chunks(gestures, 3).map((keys, i) =>
    style({
      id: i ? `style_speciaux_${i + 1}` : 'style_speciaux',
      label: `Coups spéciaux ${label}${i ? ` (${i + 1})` : ''}`,
      priority: 1,
      use: 'Chaque coup spécial du style, de la préparation au retour en garde.',
      rows: keys.map((key) => [gestureSegment(key)]),
    }),
  );
}

/** Combo qui finit par un spécial : A C B puis le 1er geste du style (et le 2e, s'il en a un). */
function comboSheet(gestures: GestureKey[]): SheetSpec {
  const [first, second] = gestures.map(gestureSegment);
  const opening = seg(
    'combo_special',
    'Combo spécial',
    8,
    15,
    'depuis la garde : direct rapide, coup de pied fouetté, gros direct du bras arrière, qui s’enchaînent sans revenir en garde',
  );
  const rows: SheetSegment[][] = [
    [opening],
    [
      {
        ...opening,
        frames: first!.frames,
        desc: `suite du même mouvement, il enchaîne directement sur son coup spécial « ${first!.label} » : ${first!.desc}`,
      },
    ],
  ];
  if (second)
    rows.push([
      seg('combo_special_2', 'Combo spécial 2', 3, 15, 'petit coup de pied fouetté depuis la garde'),
      {
        ...second,
        anim: 'combo_special_2',
        frames: Math.min(second.frames, 6),
        desc: `enchaîné aussitôt sur « ${second.label} » : ${second.desc}`,
      },
    ]);
  return style({
    id: 'style_combo',
    label: 'Combo qui finit par un spécial',
    priority: 1,
    use: 'A C B puis le coup spécial, d’un seul tenant (transitions comprises).',
    rows,
  });
}

function superSheet(game: GameStyle, gestures: GestureKey[]): SheetSpec {
  const moves = gestures.map((k) => SPECIAL_POSES[k].label.toLowerCase()).join(', ');
  const theme = [game.hint, moves].filter(Boolean).join(' ; ');
  return style({
    id: 'style_super',
    label: `Super ${game.label}`,
    priority: 2,
    use: 'La jauge pleine : il concentre son énergie, puis déchaîne son attaque ultime.',
    rows: [
      [
        seg(
          'charge',
          'Charge du super',
          6,
          10,
          "il se ramasse, serre les poings, puis se redresse d'un coup bras écartés, tête levée, prêt à tout donner (sans aura)",
        ),
      ],
      [
        seg(
          'super',
          'Super',
          8,
          15,
          `son attaque ultime, enchaînement spectaculaire de ses coups signature (${theme}) : il fonce et commence l'enchaînement`,
        ),
      ],
      [
        seg(
          'super',
          'Super',
          8,
          15,
          'suite et fin : le coup final le plus puissant, puis une pose fière avant de revenir en garde',
        ),
      ],
    ],
  });
}

/** Sujet d'une planche d'après son identifiant (le personnage, sauf les effets et l'animal du style). */
export const sheetSubject = (id: string): SheetSubject =>
  id.startsWith('style_effets') ? 'effet' : id === PET_SHEET_ID ? 'animal' : 'personnage';

function effectSheets(label: string, projectiles: SpecialSpriteKey[]): SheetSpec[] {
  return chunks(projectiles, 3).map((keys, i) => ({
    id: i ? `style_effets_${i + 1}` : 'style_effets',
    label: `Effets ${label}${i ? ` (${i + 1})` : ''}`,
    family: 'style',
    view: 'cote',
    priority: 2,
    subject: 'effet',
    effects: 'c’est le sujet de la planche',
    use: 'Les projectiles et effets du style, sans personnage : en vol (en boucle) puis l’impact.',
    rows: keys.map((key) => {
      const p = SPECIAL_POSES[key];
      const anim = key.replace(/^pj_/, '');
      return [
        seg(
          anim,
          p.label,
          6,
          12,
          `${p.desc}, qui vit en boucle (scintille, tourne, ondule) ; la dernière image rejoint la première`,
          true,
        ),
        seg(
          `${anim}_impact`,
          `${p.label} : impact`,
          4,
          14,
          "l'effet qui se brise ou explose en éclats, puis disparaît",
        ),
      ];
    }),
  }));
}

const PET_SHEET_ID = 'style_animal';

const PET_SHEET: SheetSpec = {
  id: PET_SHEET_ID,
  label: 'Animal de compagnie',
  family: 'style',
  view: 'cote',
  priority: 1,
  subject: 'animal',
  use: 'Le compagnon du Dresseur : il court, bondit, attend et fait la fête.',
  rows: [
    [
      seg(
        'animal_course',
        'Course',
        6,
        12,
        'galop complet : pattes tendues, regroupées, tendues, oreilles au vent, langue pendante',
        true,
      ),
    ],
    [
      seg(
        'animal_bond',
        'Bond',
        6,
        12,
        "il s'élance, bondit très haut en diagonale (aucun sol en l'air), puis retombe sur ses pattes",
      ),
    ],
    [
      seg(
        'animal_repos',
        'Repos',
        4,
        6,
        'assis ou debout, il halète, la queue remue ; la dernière image rejoint la première',
        true,
      ),
      seg('animal_joie', 'Joie', 4, 10, 'il saute sur place en tournant, tout content'),
    ],
  ],
};

/** Planches du style d'un personnage, d'après les images que le jeu demande à ce style. */
export function styleSheets(game: GameStyle): SheetSpec[] {
  const gestures = game.poses.filter(isGesture);
  const projectiles = game.poses.filter(isProjectile);
  const sheets: SheetSpec[] = [];
  if (gestures.length)
    sheets.push(...specialSheets(game.label, gestures), comboSheet(gestures), superSheet(game, gestures));
  if (projectiles.length) sheets.push(...effectSheets(game.label, projectiles));
  if (game.poses.includes('pj_pet_idle')) sheets.push(PET_SHEET);
  return sheets;
}
