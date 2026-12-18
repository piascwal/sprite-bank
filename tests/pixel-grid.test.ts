/* Vrai pixel art du look 8 bits : grille fixe, palette limitée, alpha franc, gabarit 8 bits cohérent. */
import { describe, expect, it } from 'vitest';
import {
  cellToPixels,
  harmonicFix,
  pixelStats,
  pixelizeSheet,
  sheetGrid,
  type Rgba,
} from '../src/assets/pixel-grid';
import { ANIM_NORM, PIXEL8_NORM, PIXEL8_PIXEL, normFor } from '../src/assets/sheet-norm';

const SIZE = 256;

/** Un « faux » pixel art d'IA : un personnage en gros pixels de `period` px, bords flous, alpha en dégradé. */
function fakeSheet(period: number, cells = 2): Rgba {
  const width = SIZE * cells;
  const data = new Uint8ClampedArray(width * SIZE * 4);
  const colors = [
    [20, 20, 20],
    [200, 150, 110],
    [40, 70, 160],
    [240, 240, 240],
  ];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < width; x++) {
      const lx = x % SIZE;
      // silhouette : un rectangle de 30 × 40 gros pixels posé sur le sol
      const ax = Math.floor((lx - 56) / period);
      const ay = Math.floor((y - (ANIM_NORM.ground - 40 * period)) / period);
      if (ax < 0 || ax >= 30 || ay < 0 || ay >= 40) continue;
      const [r, g, b] = colors[(ax * 7 + ay * 3) % colors.length]!;
      // bord de gros pixel flou et semi-transparent, comme une image d'IA réduite
      const edge = (lx - 56) % period < 1 || y % period < 1;
      const i = (y * width + x) * 4;
      data.set([r! + (edge ? 9 : 0), g! - (edge ? 7 : 0), b!, edge ? 170 : 255], i);
    }
  return { width, height: SIZE, data };
}

describe('vrai pixel art 8 bits', () => {
  it('gabarit 8 bits : même case et même sol, taille debout et case en pixels entiers', () => {
    expect(normFor('pixel8')).toBe(PIXEL8_NORM);
    expect(normFor('vie')).toBe(ANIM_NORM);
    for (const v of [
      PIXEL8_NORM.frameWidth,
      PIXEL8_NORM.frameHeight,
      PIXEL8_NORM.ground,
      PIXEL8_NORM.standing,
    ])
      expect(v % PIXEL8_PIXEL).toBe(0);
  });

  it('une couleur par bloc, alpha franc, palette limitée', () => {
    const fake = fakeSheet(4.8);
    expect(pixelStats(fake).semi).toBeGreaterThan(0);
    const { image, small } = pixelizeSheet(fake, { frameWidth: SIZE, frameHeight: SIZE, zoom: 160 / 192 });
    const stats = pixelStats(image);
    expect(stats.semi).toBe(0);
    expect(stats.colors).toBeLessThanOrEqual(32);
    expect(small.width * PIXEL8_PIXEL).toBe(image.width);
    // chaque bloc de PIXEL8_PIXEL × PIXEL8_PIXEL est d'une seule couleur
    const d = image.data;
    for (let y = 0; y < image.height; y++)
      for (let x = 0; x < image.width; x++) {
        const i = (y * image.width + x) * 4;
        const j = ((y - (y % PIXEL8_PIXEL)) * image.width + (x - (x % PIXEL8_PIXEL))) * 4;
        expect(d[i + 3]).toBe(d[j + 3]);
        if (d[i + 3]) expect([d[i], d[i + 1], d[i + 2]]).toEqual([d[j], d[j + 1], d[j + 2]]);
      }
  });

  it('les pieds restent sur la ligne de sol', () => {
    const { image } = pixelizeSheet(fakeSheet(4.8, 1), {
      frameWidth: SIZE,
      frameHeight: SIZE,
      zoom: 160 / 192,
    });
    let lowest = -1;
    for (let y = 0; y < image.height; y++)
      for (let x = 0; x < image.width; x++) if (image.data[(y * image.width + x) * 4 + 3]) lowest = y;
    expect(Math.abs(lowest + 1 - ANIM_NORM.ground)).toBeLessThanOrEqual(PIXEL8_PIXEL);
  });

  it('reconnaît une planche en gros pixels réguliers, pas un dessin détaillé', () => {
    expect(sheetGrid(fakeSheet(4.8), SIZE, SIZE).regular).toBe(true);
    const noise = fakeSheet(4.8);
    // dessin détaillé : chaque pixel de sa couleur
    for (let i = 0; i < noise.data.length; i += 4)
      if (noise.data[i + 3]) noise.data.set([(i * 13) % 256, (i * 7) % 256, (i * 29) % 256, 255], i);
    expect(sheetGrid(noise, SIZE, SIZE).regular).toBe(false);
  });
});

describe('prompts calibrés pour la grille', () => {
  it('les prompts de planches 32 bits et 8 bits demandent une grille régulière sans anticrénelage', async () => {
    const { buildSheetPrompt, sheetsFor } = await import('../src/catalog/anim-sheets');
    const { makeCharacter } = await import('../src/catalog/roster');
    const char = makeCharacter({ id: 't', name: 'TEST', style: 'boxe', color: '#fff' });
    for (const sheet of sheetsFor(char)) {
      const prompt = buildSheetPrompt(char, sheet);
      expect(prompt, sheet.id).toContain('grille régulière');
      expect(prompt, sheet.id).toContain('aucun anticrénelage');
    }
  });
});

describe('fond et bords', () => {
  it('le fond magenta de l’IA ne compte jamais dans la palette', async () => {
    const { pixelizeImage } = await import('../src/assets/pixel-grid');
    const w = 64;
    const data = new Uint8ClampedArray(w * w * 4);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const inside = x > 16 && x < 48 && y > 16 && y < 48;
        data.set(inside ? [40, 160, 60, 255] : [233, 12, 220, 255], (y * w + x) * 4);
      }
    const out = pixelizeImage({ width: w, height: w, data }, { block: 2, colors: 16 });
    for (let i = 0; i < out.data.length; i += 4) {
      if (!out.data[i + 3]) continue;
      expect(out.data[i]! > 150 && out.data[i + 2]! > 150 && out.data[i + 1]! < 80).toBe(false);
    }
    expect(out.data[3]).toBe(0);
  });

  it('une texture opaque reste pleine jusqu’au bord, même de taille impaire', async () => {
    const { pixelizeImage } = await import('../src/assets/pixel-grid');
    const w = 33;
    const data = new Uint8ClampedArray(w * w * 4);
    for (let i = 0; i < data.length; i += 4) data.set([30 + (i % 50), 140, 40, 255], i);
    const out = pixelizeImage({ width: w, height: w, data }, { block: 2, colors: 8 });
    for (let i = 3; i < out.data.length; i += 4) expect(out.data[i]).toBe(255);
  });

  it('une grille détectée 2 ou 3 fois trop grosse est ramenée à la vraie taille', () => {
    expect(harmonicFix(14.4, 4.8)).toBeCloseTo(4.8);
    expect(harmonicFix(9.8, 4.8)).toBeCloseTo(4.9);
    expect(harmonicFix(5.5, 4.8)).toBe(5.5);
    // disque en gros pixels de 4,8 px dont les couleurs changent par paquets de 3 (la détection voit 14,4 px)
    const P = 4.8;
    const data = new Uint8ClampedArray(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const ax = Math.floor((x - 56) / P);
        const ay = Math.floor((y - 56) / P);
        if ((ax - 15) ** 2 + (ay - 15) ** 2 > 225) continue;
        const v = (Math.floor(ax / 3) * 7 + Math.floor(ay / 3) * 3) % 5;
        data.set([40 + v * 40, 200 - v * 30, 90 + v * 20, 255], (y * SIZE + x) * 4);
      }
    const out = cellToPixels(
      { width: SIZE, height: SIZE, data },
      PIXEL8_PIXEL,
      true,
      160 / 192,
      ANIM_NORM.ground,
    );
    // le bord garde son escalier fin : beaucoup de largeurs de ligne différentes (6 avec la grille trop grosse)
    const widths = new Set<number>();
    for (let y = 0; y < out.height; y++) {
      let n = 0;
      for (let x = 0; x < out.width; x++) if (out.data[(y * out.width + x) * 4 + 3]) n++;
      if (n) widths.add(n);
    }
    expect(widths.size).toBeGreaterThanOrEqual(9);
  });
});
