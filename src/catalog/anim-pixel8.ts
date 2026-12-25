/* Look 8 bits : le même personnage, simplifié comme sur les consoles 8 bits, en planches courtes (4 images
   au plus par animation). Vue de côté, tourné vers la droite, même gabarit que les autres planches
   (l'atelier les ramène à la même case et à la même taille debout). Les noms d'animation commencent par
   p8_ pour qu'un jeu ne les confonde jamais avec celles du look 32 bits (p8_v_ pour les véhicules).
   Ici, l'essentiel (base, actions) ; le reste de la bibliothèque est rangé par thème dans
   anim-pixel8-emotions.ts, anim-pixel8-mouvements.ts, anim-pixel8-ensemble.ts et
   anim-pixel8-skate.ts. */
import { PIXEL8_TOGETHER_SHEETS } from './anim-pixel8-ensemble';
import { PIXEL8_EMOTION_SHEETS } from './anim-pixel8-emotions';
import { PIXEL8_MOVE_SHEETS } from './anim-pixel8-mouvements';
import { PIXEL8_CHECK_SHEETS } from './anim-pixel8-check';
import { PIXEL8_DUO_SHEETS } from './anim-pixel8-duo';
import { PIXEL8_FILMS_SHEETS } from './anim-pixel8-films';
import { PIXEL8_TANDEM_SHEETS } from './anim-pixel8-tandem';
import { PIXEL8_SKATE_SHEETS } from './anim-pixel8-skate';
import { PIXEL8_SKATE_SPECIAUX } from './anim-pixel8-skate-speciaux';
import { seg, type SheetSpec } from './anim-types';
import { PIXEL_GRID } from './prompts';

/** Au plus 4 images par animation dans le look 8 bits (vérifié par les tests). */
export const PIXEL8_MAX_FRAMES = 4;

/** Direction artistique du look 8 bits, à la place de celle du 32 bits. */
export const PIXEL8_STYLE =
  "VRAI pixel art 8 bits façon console des années 80 (NES, Master System) : TRÈS gros pixels carrés bien visibles, palette réduite (4 couleurs au plus par personnage, plus un contour noir d'un gros pixel), aucun dégradé, aucun ombrage fin, très peu de détails (les yeux font 1 ou 2 gros pixels, la bouche 1 trait), silhouette lisible. Ce n'est PAS du pixel art fin ni détaillé : si un détail demande des pixels plus petits, supprime le détail. " +
  "C'est le même personnage que l'image de référence, simplifié : l'image de référence ne sert que pour ses couleurs principales, sa coiffure et ses vêtements, pas pour son niveau de détail. " +
  `${PIXEL_GRID} ; debout, le personnage mesure environ 40 gros pixels de haut, pas plus`;

const pixel8 = (spec: Omit<SheetSpec, 'family' | 'view'>): SheetSpec => ({
  ...spec,
  family: 'pixel8',
  view: 'cote',
});

export const PIXEL8_SHEETS: readonly SheetSpec[] = [
  pixel8({
    id: 'p8_base',
    label: '8 bits : repos, marche, saut',
    priority: 2,
    use: 'L’essentiel d’un jeu de plateforme rétro, en 8 bits.',
    rows: [
      [
        seg('p8_repos', 'Repos', 2, 3, 'debout, il respire : le buste monte puis redescend', true),
        seg('p8_marche', 'Marche', 4, 8, 'cycle de marche complet en 4 temps, bras qui balancent', true),
      ],
      [
        seg('p8_course', 'Course', 4, 10, 'cycle de course complet en 4 temps, penché en avant', true),
        seg('p8_saut', 'Saut', 3, 8, "impulsion accroupi, en l'air jambes repliées, réception"),
      ],
      [
        seg('p8_accroupi', 'Accroupi', 1, 1, 'accroupi, les mains sur les genoux'),
        seg(
          'p8_grimper',
          'Grimper',
          2,
          6,
          "de dos, il grimpe à une échelle invisible, un bras puis l'autre",
          true,
        ),
      ],
    ],
  }),
  pixel8({
    id: 'p8_actions',
    label: '8 bits : coup, touché, victoire',
    priority: 2,
    use: 'Agir et réagir dans un jeu rétro : frapper, lancer, être touché, gagner, perdre.',
    rows: [
      [
        seg(
          'p8_coup',
          'Coup',
          3,
          10,
          'il arme puis lance un coup de poing vers la droite, et revient en garde',
        ),
        seg(
          'p8_lancer',
          'Lancer',
          3,
          10,
          'il arme le bras derrière la tête et lance un objet invisible vers la droite',
        ),
      ],
      [
        seg('p8_touche', 'Touché', 2, 8, 'il recule sous le choc, grimace, puis se remet'),
        seg('p8_ko', 'KO', 3, 6, 'il tombe à la renverse et reste allongé au sol'),
      ],
      [seg('p8_victoire', 'Victoire', 2, 4, 'bras levés, il saute de joie sur place', true)],
    ],
  }),
  // Émotions et vie intérieure, puis mouvements, puis les autres et les véhicules.
  ...PIXEL8_EMOTION_SHEETS.map(pixel8),
  ...PIXEL8_MOVE_SHEETS.map(pixel8),
  ...PIXEL8_TOGETHER_SHEETS.map(pixel8),
  ...PIXEL8_SKATE_SHEETS.map(pixel8),
  ...PIXEL8_DUO_SHEETS.map(pixel8),
  ...PIXEL8_TANDEM_SHEETS.map(pixel8),
  ...PIXEL8_CHECK_SHEETS.map(pixel8),
  ...PIXEL8_FILMS_SHEETS.map(pixel8),
  pixel8(PIXEL8_SKATE_SPECIAUX),
];
