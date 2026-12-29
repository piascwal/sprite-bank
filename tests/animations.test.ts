/* Planches d'animation : le catalogue respecte la limite de l'IA (3 lignes, 2 mouvements par ligne), chaque
   personnage a ses planches de style, les prompts sont complets, et la découpe retrouve les images. */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROMPTS_EPROUVES } from '../src/catalog/prompts-eprouves';
import { copyAnimationsForNeeds } from '../scripts/copy-for-game.mjs';
import { ANIM_NORM } from '../src/assets/sheet-norm';
import { findFrames, layoutFrames } from '../src/assets/sheet-slicer';
import { MAX_PER_ROW, MAX_ROWS, buildSheetPrompt, sheetsFor } from '../src/catalog/anim-sheets';
import { sheetAnimations } from '../src/catalog/anim-types';
import { STYLE_IDS } from '../src/catalog/needs';
import { makeCharacter } from '../src/catalog/roster';

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const ids = read<string[]>('characters/index.json');
const characters = ids.map((id) => {
  const file = read<{ name: string; style: string; color: string }>(join('characters', id, 'character.json'));
  return makeCharacter({ id, name: file.name, style: file.style, color: file.color });
});

describe('catalogue des planches', () => {
  it.each(STYLE_IDS.map((s) => [s]))('style %s : planches dans la limite de l’IA', (style) => {
    const char = makeCharacter({ id: 't', name: 'TEST', style, color: '#fff' });
    const sheets = sheetsFor(char);
    expect(new Set(sheets.map((s) => s.id)).size).toBe(sheets.length);
    for (const sheet of sheets) {
      expect(sheet.rows.length, sheet.id).toBeGreaterThan(0);
      expect(sheet.rows.length, sheet.id).toBeLessThanOrEqual(MAX_ROWS);
      for (const row of sheet.rows) {
        expect(row.length, sheet.id).toBeLessThanOrEqual(MAX_PER_ROW);
        expect(
          row.reduce((n, s) => n + s.frames, 0),
          sheet.id,
        ).toBeLessThanOrEqual(10);
      }
      const names = sheetAnimations(sheet).map((a) => a.name);
      expect(new Set(names).size, sheet.id).toBe(names.length);
    }
  });

  it.each(characters.map((c) => [c.id, c] as const))('%s : planches de ses coups spéciaux', (_id, char) => {
    const sheets = sheetsFor(char);
    expect(sheets.some((s) => s.family === 'style')).toBe(true);
    // rangées par priorité : l'essentiel d'abord
    expect(sheets.map((s) => s.priority)).toEqual([...sheets.map((s) => s.priority)].sort());
    for (const family of ['combat', 'combo', 'vue', 'vie'])
      expect(
        sheets.some((s) => s.family === family),
        family,
      ).toBe(true);
  });

  it('prompt complet : personnage, lignes, fond, aucun texte', () => {
    for (const char of characters)
      for (const sheet of sheetsFor(char)) {
        const prompt = buildSheetPrompt(char, sheet);
        expect(prompt).toContain(char.name);
        expect(prompt).toContain('FOND TRANSPARENT');
        expect(prompt).not.toMatch(/magenta|#FF00FF/i);
        // un prompt éprouvé garde sa propre disposition (celle qui a marché)
        if (!PROMPTS_EPROUVES[sheet.id]) {
          expect(prompt).toContain(`Ligne ${sheet.rows.length} `);
          expect(prompt).not.toContain(`Ligne ${sheet.rows.length + 1} `);
        }
        expect(prompt).toContain('AUCUN texte');
        expect(prompt).toContain('TRANSPARENT');
      }
  });
});

/** Planche factice : des rectangles pleins (les « images ») sur fond transparent. */
function fakeSheet(w: number, h: number, boxes: [number, number, number, number][]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (const [x0, y0, x1, y1] of boxes)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data[(y * w + x) * 4 + 3] = 255;
  return data;
}

describe('découpe d’une planche', () => {
  const W = 400;
  const H = 300;
  // ligne 1 : 3 images (une en l'air) et une étiquette de texte au-dessus ; ligne 2 : 2 + 2 images
  const boxes: [number, number, number, number][] = [
    [10, 2, 40, 8], // texte « RUN » : ignoré
    [10, 20, 50, 120],
    [80, 10, 120, 100], // saut : plus haut que les autres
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

  it('retrouve chaque image, sans le texte', () => {
    const found = findFrames(fakeSheet(W, H, boxes), W, H, [3, 4]);
    expect(found.map((r) => r.length)).toEqual([3, 4]);
    expect(found[0]![0]).toMatchObject({ x0: 10, y0: 20, x1: 50, y1: 120 });
  });

  it('range une animation par ligne, et le saut garde sa hauteur', () => {
    const layout = layoutFrames(findFrames(fakeSheet(W, H, boxes), W, H, [3, 4]), rows);
    expect(layout.warnings).toEqual([]);
    expect(layout.animations.map((a) => [a.name, a.row, a.frames])).toEqual([
      ['garde', 0, 3],
      ['parade', 1, 2],
      ['touche', 2, 2],
    ]);
    expect(layout.columns).toBe(3);
    const [first, jump] = layout.placements;
    const k = first!.scale;
    // les pieds du 1er sont sur la ligne de sol, ceux du saut 20 pixels (à l'échelle) plus haut
    expect(Math.abs(first!.dy + 100 * k - ANIM_NORM.ground)).toBeLessThanOrEqual(1);
    expect(Math.abs(jump!.dy + 90 * k - (first!.dy + 100 * k - 20 * k))).toBeLessThanOrEqual(1);
    // chaque image est centrée dans sa case
    expect(Math.abs(first!.dx + 20 * k - layout.frameWidth / 2)).toBeLessThanOrEqual(2);
  });

  it('signale une image manquante', () => {
    const layout = layoutFrames(findFrames(fakeSheet(W, H, boxes.slice(0, 7)), W, H, [3, 4]), rows);
    expect(layout.warnings[0]).toContain('3 image(s) trouvée(s) au lieu de 4');
    expect(layout.animations.find((a) => a.name === 'touche')!.frames).toBe(1);
  });

  it('recoupe deux images collées au creux entre elles', () => {
    // les deux dernières images de la ligne 2 se touchent par un mince pont de pixels
    const joined = [
      ...boxes.slice(0, 6),
      [200, 190, 250, 270],
      [250, 250, 260, 254],
      [260, 170, 300, 270],
    ] as typeof boxes;
    const layout = layoutFrames(findFrames(fakeSheet(W, H, joined), W, H, [3, 4]), rows);
    expect(layout.animations.map((a) => a.frames)).toEqual([3, 2, 2]);
    expect(layout.warnings.join()).toContain('recoupée');
  });

  it('recoupe même quand la moitié des blocs sont des images collées', () => {
    // 2 images seules, puis deux blocs de 3 images allongées qui se touchent (personnage couché)
    const lying = (x: number): [number, number, number, number][] => [
      [x, 60, x + 60, 80],
      [x + 60, 70, x + 62, 72],
      [x + 62, 60, x + 122, 80],
      [x + 122, 70, x + 124, 72],
      [x + 124, 60, x + 184, 80],
    ];
    const sheet = [[0, 20, 40, 80], [50, 20, 90, 80], ...lying(100), ...lying(300)] as typeof boxes;
    const found = findFrames(fakeSheet(500, 100, sheet), 500, 100, [8]);
    expect(found[0]).toHaveLength(8);
  });

  it('remet à l’endroit une image retournée', () => {
    // une silhouette en « L » (bras tendu vers la droite) ; la 3e est tournée vers la gauche
    const L = (x: number, mirror = false): [number, number, number, number][] =>
      mirror
        ? [
            [x + 20, 20, x + 40, 120],
            [x, 30, x + 20, 45],
          ]
        : [
            [x, 20, x + 20, 120],
            [x + 20, 30, x + 40, 45],
          ];
    const sheet = [...L(10), ...L(80), ...L(150, true), ...L(220)];
    const found = findFrames(fakeSheet(W, H, sheet), W, H, [4]);
    expect(found[0]!.map((f) => !!f.flip)).toEqual([false, false, true, false]);
  });

  it('refuse des lignes collées', () => {
    expect(() => findFrames(fakeSheet(W, H, [[10, 10, 50, 290]]), W, H, [3, 4])).toThrow(/ligne/);
  });
});

describe('copie vers un jeu', () => {
  it('ne copie que les planches demandées', () => {
    const none = copyAnimationsForNeeds({ common: [] }, mkdtempSync(join(tmpdir(), 'anim-')));
    expect(none.copied).toBe(0);
    const all = copyAnimationsForNeeds(
      { common: [], animations: ['*'] },
      mkdtempSync(join(tmpdir(), 'anim-')),
    );
    const life = copyAnimationsForNeeds(
      { common: [], animations: ['vie'] },
      mkdtempSync(join(tmpdir(), 'anim-')),
    );
    expect(life.copied).toBeLessThanOrEqual(all.copied);
  });
});

describe('images retournées', () => {
  it('ne retourne pas deux animations d’une même ligne qui regardent de deux côtés', () => {
    // repos isométrique : 4 images vers la droite, puis 4 vers la gauche (une vraie planche de TOTO)
    const L = (x: number, mirror: boolean): [number, number, number, number][] => [
      [mirror ? x + 20 : x, 20, mirror ? x + 40 : x + 20, 120],
      [mirror ? x : x + 20, 30, mirror ? x + 20 : x + 40, 45],
    ];
    const sheet = Array.from({ length: 8 }, (_, i) => L(10 + i * 60, i >= 4)).flat();
    const flips = (groups?: number[][]) =>
      findFrames(fakeSheet(500, 150, sheet), 500, 150, [8], groups)[0]!.filter((f) => f.flip).length;
    expect(flips()).toBe(8);
    expect(flips([[4, 4]])).toBe(0);
  });
});
