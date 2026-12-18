/* Réglages avant/après du vrai pixel art à l'import (couleurs, grille du dessin, nettoyage). */
import { describe, expect, it } from 'vitest';
import { pixelStats, type Rgba } from '../src/assets/pixel-grid';
import { choicesFor, convertSheet, defaultSettings } from '../src/assets/pixel-review';
import { ANIM_NORM } from '../src/assets/sheet-norm';

const SIZE = 256;

/** Un personnage en gros pixels de `period` px (couleurs variées), posé sur le sol ; `alpha` sur tout le dessin. */
function sheet(period: number, alpha = 255): Rgba {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const ax = Math.floor((x - 56) / period);
      const ay = Math.floor((y - (ANIM_NORM.ground - 40 * period)) / period);
      if (ax < 0 || ax >= 30 || ay < 0 || ay >= 40) continue;
      const v = (ax * 37 + ay * 23) % 200;
      data.set([30 + v, 220 - v, (v * 3) % 255, alpha], (y * SIZE + x) * 4);
    }
  return { width: SIZE, height: SIZE, data };
}

const shape8 = { family: 'pixel8' as const, frameWidth: SIZE, frameHeight: SIZE };
const shape32 = { family: 'vie' as const, frameWidth: SIZE, frameHeight: SIZE };
const alphaAt = (img: Rgba, x: number, y: number) => img.data[(y * img.width + x) * 4 + 3];

describe('réglages du vrai pixel art à l’import', () => {
  it('réglages par défaut proposés dans la liste des couleurs', () => {
    for (const family of ['pixel8', 'vie'] as const)
      expect(choicesFor(family)).toContain(defaultSettings(family).colors);
  });

  it('8 bits : alpha franc et palette limitée au nombre de couleurs choisi', () => {
    const settings = { ...defaultSettings('pixel8'), colors: 16 };
    const { image, warning } = convertSheet(sheet(4), shape8, settings);
    const stats = pixelStats(image);
    expect(stats.semi).toBe(0);
    expect(stats.colors).toBeLessThanOrEqual(16);
    expect(warning).toBeNull();
  });

  it('32 bits déjà en vrai pixel art : rien ne change, rien à signaler', () => {
    const img = sheet(3);
    const { gap, warning } = convertSheet(img, shape32, defaultSettings('vie'));
    expect(gap.shape).toBe(0);
    expect(gap.color).toBeLessThan(1);
    expect(warning).toBeNull();
  });

  it('le nettoyage retire un pixel seul, et seulement s’il est demandé', () => {
    const img = sheet(1);
    img.data.set([255, 0, 0, 255], (10 * SIZE + 10) * 4);
    const base = { ...defaultSettings('vie'), detect: false };
    expect(alphaAt(convertSheet(img, shape32, base).image, 10, 10)).toBe(0);
    expect(alphaAt(convertSheet(img, shape32, { ...base, clean: false }).image, 10, 10)).toBe(255);
  });

  it('une planche en transparence douce (lueur) est signalée', () => {
    const { warning } = convertSheet(sheet(3, 120), shape32, defaultSettings('vie'));
    expect(warning).toMatch(/transparence/);
  });
});

describe('8 bits sans réduction forcée', () => {
  it('même gabarit que les autres planches : le dessin n’est jamais réduit à une grille fixe', async () => {
    const { ANIM_NORM, normFor } = await import('../src/assets/sheet-norm');
    expect(normFor('pixel8').standing).toBe(ANIM_NORM.standing);
    expect(choicesFor('pixel8')).toEqual(choicesFor('vie'));
  });
});
