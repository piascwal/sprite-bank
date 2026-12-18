/* Gabarit commun des planches d'animation : toute planche importée a la même case, le personnage debout
   la même taille et les pieds sur la même ligne de sol, quelle que soit la taille du dessin de l'IA. */
import { describe, expect, it } from 'vitest';
import { ANIM_NORM } from '../src/assets/sheet-norm';
import { findFrames, layoutFrames } from '../src/assets/sheet-slicer';
import { ANIM_HEIGHTS } from '../src/catalog/anim-heights';
import { sheetsFor } from '../src/catalog/anim-sheets';
import { sheetAnimations } from '../src/catalog/anim-types';
import { STYLE_IDS } from '../src/catalog/needs';
import { makeCharacter } from '../src/catalog/roster';

type Box = [number, number, number, number];

/** Planche factice : des rectangles pleins (les « images ») sur fond transparent. */
function fakeSheet(w: number, h: number, boxes: Box[]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (const [x0, y0, x1, y1] of boxes)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data[(y * w + x) * 4 + 3] = 255;
  return data;
}

const W = 400;
const H = 300;
const boxes: Box[] = [
  [10, 20, 50, 120],
  [80, 10, 120, 100],
  [150, 20, 200, 120],
  [10, 170, 50, 270],
  [70, 170, 110, 270],
  [200, 190, 250, 270],
  [280, 170, 320, 270],
];
const rows = [
  [{ anim: 'garde', label: 'Garde', frames: 3, fps: 12, loop: true }],
  [
    { anim: 'parade', label: 'Parade', frames: 2, fps: 12 },
    { anim: 'touche', label: 'Touché', frames: 2, fps: 12 },
  ],
];

describe('gabarit commun des planches', () => {
  it('range toute planche dans le même gabarit, quelle que soit la taille du dessin', () => {
    const small = layoutFrames(findFrames(fakeSheet(W, H, boxes), W, H, [3, 4]), rows);
    // la même planche dessinée deux fois plus grande
    const big = boxes.map((b) => b.map((v) => v * 2) as Box);
    const large = layoutFrames(findFrames(fakeSheet(W * 2, H * 2, big), W * 2, H * 2, [3, 4]), rows);
    for (const layout of [small, large]) {
      expect([layout.frameWidth, layout.frameHeight, layout.ground]).toEqual([
        ANIM_NORM.frameWidth,
        ANIM_NORM.frameHeight,
        ANIM_NORM.ground,
      ]);
      // le personnage debout mesure la hauteur commune
      const first = layout.placements[0]!;
      expect(Math.round((first.src.y1 - first.src.y0) * first.scale)).toBe(ANIM_NORM.standing);
    }
    small.placements.forEach((p, i) => {
      // au pixel près (arrondis)
      expect(Math.abs(p.dx - large.placements[i]!.dx)).toBeLessThanOrEqual(1);
      expect(Math.abs(p.dy - large.placements[i]!.dy)).toBeLessThanOrEqual(1);
    });
  });

  it('remet à la taille une ligne dessinée plus petite, pas une ligne accroupie', () => {
    // ligne 1 debout (100 px), ligne 2 dessinée à 70 % ; ligne 3 accroupie (77 px) à la bonne taille
    const sheet: Box[] = [
      [10, 20, 50, 120],
      [80, 20, 120, 120],
      [10, 160, 40, 230],
      [80, 160, 110, 230],
      [10, 263, 50, 340],
      [80, 263, 120, 340],
    ];
    const segs = [
      [{ anim: 'garde', label: 'Garde', frames: 2, fps: 8 }],
      [{ anim: 'marche_avant', label: 'Marche', frames: 2, fps: 8 }],
      [{ anim: 'garde_basse', label: 'Garde basse', frames: 2, fps: 8 }],
    ];
    const layout = layoutFrames(findFrames(fakeSheet(W, 360, sheet), W, 360, [2, 2, 2]), segs);
    expect(layout.warnings).toEqual([
      expect.stringContaining('Ligne 2 : personnage dessiné 30 % plus petit'),
    ]);
    const heights = layout.placements.map((p) => Math.round((p.src.y1 - p.src.y0) * p.scale));
    expect(heights).toEqual([192, 192, 192, 192, 148, 148]);
  });

  it('un effet est seulement réduit s’il dépasse de la case', () => {
    const fx = [[{ anim: 'boule', label: 'Boule', frames: 2, fps: 12 }]];
    const tiny = layoutFrames(
      findFrames(
        fakeSheet(W, 100, [
          [10, 40, 40, 70],
          [80, 40, 110, 70],
        ]),
        W,
        100,
        [2],
      ),
      fx,
      {
        subject: 'effet',
      },
    );
    expect(tiny.placements[0]!.scale).toBe(1);
    const huge = layoutFrames(
      findFrames(
        fakeSheet(900, 700, [
          [10, 10, 400, 690],
          [450, 10, 890, 690],
        ]),
        900,
        700,
        [2],
      ),
      fx,
      {
        subject: 'effet',
      },
    );
    expect(huge.placements[0]!.scale).toBeLessThan(1);
    expect(huge.warnings).toEqual([]);
  });

  it('chaque mouvement de taille particulière existe au catalogue', () => {
    const names = new Set(
      STYLE_IDS.flatMap((style) =>
        sheetsFor(makeCharacter({ id: 't', name: 'TEST', style, color: '#fff' })).flatMap((s) =>
          sheetAnimations(s).map((a) => a.name),
        ),
      ),
    );
    for (const anim of Object.keys(ANIM_HEIGHTS)) expect(names.has(anim), anim).toBe(true);
  });
});

describe('postures couchées ou inconnues', () => {
  it('une posture inconnue (couché, à l’horizontale) n’est pas agrandie à la taille debout', () => {
    // lignes 1 et 2 debout (100 px) ; ligne 3 : allongé, 40 px de haut, mouvement absent de la table
    const sheet: Box[] = [
      [10, 20, 50, 120],
      [80, 20, 120, 120],
      [10, 150, 50, 250],
      [80, 150, 120, 250],
      [10, 300, 110, 340],
      [130, 300, 230, 340],
    ];
    const segs = [
      [{ anim: 'garde', label: 'Garde', frames: 2, fps: 8 }],
      [{ anim: 'marche_avant', label: 'Marche', frames: 2, fps: 8 }],
      [{ anim: 'pose_inconnue_allongee', label: 'Allongé', frames: 2, fps: 8 }],
    ];
    const layout = layoutFrames(findFrames(fakeSheet(W, 360, sheet), W, 360, [2, 2, 2]), segs);
    expect(layout.warnings).toEqual([expect.stringContaining('Ligne 3 : posture inhabituelle')]);
    const heights = layout.placements.map((p) => Math.round((p.src.y1 - p.src.y0) * p.scale));
    expect(heights.slice(4)).toEqual([77, 77]);
  });

  it('les mouvements couchés ou à l’horizontale de la bibliothèque 8 bits ne mesurent pas la taille', () => {
    for (const anim of ['p8_dort', 'p8_nage', 'p8_nage_dessous', 'p8_roulade', 'p8_ramper', 'p8_endormir'])
      expect(ANIM_HEIGHTS[anim]).toBe(0);
  });
});
