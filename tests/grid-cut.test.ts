/* Découpe des planches de quartiers en grille, et grille demandée dans leur prompt. */
import { describe, expect, it } from 'vitest';
import { findCuts, gridCells } from '../src/assets/grid-cut';
import {
  buildQuartierSheetPrompt,
  quartierCell,
  sheetLayout,
  type QuartierElement,
} from '../src/catalog/quartiers';

/** Une planche magenta de w × h avec des rectangles de sujet (gris). */
function sheet(w: number, h: number, boxes: [number, number, number, number][]): Uint8ClampedArray {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) d.set([255, 0, 255, 255], p * 4);
  for (const [x0, y0, x1, y1] of boxes)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([90, 90, 90, 255], (y * w + x) * 4);
  return d;
}

describe('découpe en grille', () => {
  it('garde la coupe régulière quand la bande est vide', () => {
    expect(findCuts([1, 1, 0, 0, 0, 0, 1, 1], 2)).toEqual([0, 4, 8]);
  });

  it('décale la coupe hors d’un sujet qui déborde', () => {
    // le sujet de gauche déborde de 5 px sur la 2e case ; la coupe passe dans le vide juste après
    const cells = gridCells(
      sheet(200, 100, [
        [20, 20, 105, 90],
        [130, 20, 180, 90],
      ]),
      200,
      100,
      2,
      1,
    );
    expect(cells[0]!.x1).toBeGreaterThanOrEqual(105);
    expect(cells[1]!.x0).toBeLessThanOrEqual(130);
  });

  it('range les cases de gauche à droite puis de haut en bas', () => {
    const cells = gridCells(sheet(100, 100, []), 100, 100, 2, 2);
    expect(cells.map((c) => [c.x0, c.y0])).toEqual([
      [0, 0],
      [50, 0],
      [0, 50],
      [50, 50],
    ]);
  });
});

describe('prompt de planche', () => {
  it.each([
    [2, 2, 1],
    [3, 2, 2],
    [4, 2, 2],
    [7, 4, 2],
  ])('%i variantes : %i × %i cases', (n, cols, rows) => {
    const layout = sheetLayout({ variants: Array.from({ length: n }, (_, i) => ({ name: `${i}` })) });
    expect([layout.cols, layout.rows]).toEqual([cols, rows]);
    expect(cols * rows).toBeGreaterThanOrEqual(n);
  });

  it('décrit chaque variante dans sa case', () => {
    const element: QuartierElement = {
      id: 'x-qg',
      name: 'QG',
      category: 'batiment',
      use: '',
      subject: 'Crée un bâtiment.',
      look: 'un bungalow',
      framing: "la dalle occupe 90 % de la largeur de l'image",
      variants: [
        { name: 'Âge 1' },
        { name: 'Âge 2', change: 'plus grand' },
        { name: 'Âge 3', change: 'énorme' },
      ],
    };
    const prompt = buildQuartierSheetPrompt(element);
    expect(prompt).toContain('Case 3 (Âge 3) : énorme');
    expect(prompt).toContain('largeur de sa case');
    expect(prompt).toContain('dernière case reste vide');
  });
});

describe('planche d’animation', () => {
  const rows = [
    { name: 'Marche', frames: 6, fps: 10, action: 'il marche' },
    { name: 'KO', frames: 4, fps: 10, action: 'il tombe' },
  ];
  const element: QuartierElement = {
    id: 'x-recrue-anim',
    name: 'Recrue',
    category: 'recrue',
    use: '',
    subject: 'Crée une planche.',
    look: 'un ouvrier',
    framing: 'en pied',
    variants: Array.from({ length: 10 }, (_, i) => ({ name: `${i}`, change: 'x' })),
    rows,
  };
  it('une ligne par mouvement, autant de colonnes que le plus long', () => {
    expect(sheetLayout(element)).toMatchObject({ cols: 6, rows: 2 });
    expect(buildQuartierSheetPrompt(element)).toContain(
      'Ligne 2 (KO, 4 images, les cases de droite restent vides)',
    );
  });
  it('chaque image va dans la case de sa ligne, sans recadrage', () => {
    expect(quartierCell(element, 5)).toEqual({ cell: 5, crop: false });
    expect(quartierCell(element, 6)).toEqual({ cell: 6, crop: false });
    expect(quartierCell(element, 9)).toEqual({ cell: 9, crop: false });
    expect(quartierCell({ ...element, rows: [rows[1]!, rows[0]!] }, 4)).toEqual({ cell: 6, crop: false });
  });
});
