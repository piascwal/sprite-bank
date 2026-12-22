/* Planches véhicules et look 8 bits : noms d'animation à part, 4 images au plus en 8 bits, prompts, véhicule dessiné. */
import { describe, expect, it } from 'vitest';
import { genreOf } from '../src/catalog/anim-groups';
import { buildSheetPrompt, sheetsFor } from '../src/catalog/anim-sheets';
import { PIXEL8_MAX_FRAMES, PIXEL8_SHEETS } from '../src/catalog/anim-pixel8';
import { sheetAnimations } from '../src/catalog/anim-types';
import { VEHICLE_SHEETS } from '../src/catalog/anim-vehicules';
import { makeCharacter } from '../src/catalog/roster';
import { basketable } from '../src/catalog/anim-basket';
import {
  ANIM_NORM,
  normFor,
  rowScales,
  VEHICLE_SHEET_IDS,
  type MeasuredFrame,
} from '../src/assets/sheet-norm';

const char = makeCharacter({ id: 't', name: 'TEST', style: 'boxe', color: '#fff' });
const others = sheetsFor(char).filter((s) => !['vehicule', 'pixel8', 'pixel16'].includes(s.family));
const otherNames = new Set(others.flatMap((s) => sheetAnimations(s).map((a) => a.name)));

describe('véhicules et look 8 bits', () => {
  it('rangés dans leur groupe, au catalogue de chaque héros', () => {
    const ids = sheetsFor(char).map((s) => s.id);
    for (const [sheets, genre] of [
      [VEHICLE_SHEETS, 'vehicules'],
      [PIXEL8_SHEETS, 'pixel8'],
    ] as const)
      for (const s of sheets) {
        expect(ids).toContain(s.id);
        // le skate de chaque look a son propre groupe
        expect(genreOf(s)).toBe(genre === 'pixel8' && s.id.includes('_skate') ? 'skate8' : genre);
      }
  });

  it('des noms d’animation qui ne se confondent pas avec les autres planches', () => {
    for (const [sheets, prefix] of [
      [VEHICLE_SHEETS, /^v_/],
      [PIXEL8_SHEETS, /^p8_/],
    ] as const)
      for (const s of sheets)
        for (const a of sheetAnimations(s)) {
          expect(a.name, s.id).toMatch(prefix);
          expect(otherNames.has(a.name)).toBe(false);
        }
  });

  it('8 bits : 4 images au plus par animation, style 8 bits dans le prompt', () => {
    for (const s of PIXEL8_SHEETS) {
      for (const a of sheetAnimations(s)) expect(a.frames, a.name).toBeLessThanOrEqual(PIXEL8_MAX_FRAMES);
      const prompt = buildSheetPrompt(char, s);
      expect(prompt).toContain('8 bits');
      expect(prompt).not.toContain('32 bits');
    }
  });

  it('véhicules : dessiné avec le personnage, sauf le passager (bus, train : mimé)', () => {
    for (const s of VEHICLE_SHEETS) {
      const prompt = buildSheetPrompt(char, s);
      if (s.vehicle) expect(prompt, s.id).toMatch(/dessine aussi/);
      else expect(prompt, s.id).toMatch(/invisible/);
    }
  });

  it('les planches avec véhicule dessiné sont celles de norme.json, hors panier', () => {
    const drawn = sheetsFor(char)
      .filter((s) => s.vehicle)
      .map((s) => s.id)
      .sort();
    expect(drawn).toEqual([...VEHICLE_SHEET_IDS].sort());
    for (const s of sheetsFor(char).filter((s) => s.vehicle)) expect(basketable(s), s.id).toBe(false);
  });
});

describe('échelle des planches avec véhicule', () => {
  const frame = (height: number, side = 60): MeasuredFrame => ({
    anim: 'v_x',
    height,
    up: height,
    left: side,
    right: side,
  });

  it('une seule échelle, d’après l’image la plus haute', () => {
    const norm = normFor('pixel8', true);
    const { scales, warnings } = rowScales([[frame(400)], [frame(300)]], 'personnage', norm, 1);
    expect(scales[0]).toBeCloseTo(norm.standing / 400);
    expect(scales[1]).toBe(scales[0]);
    expect(warnings).toEqual([]);
    expect(norm.frameWidth).toBe(2 * ANIM_NORM.frameWidth);
  });

  it('réduite si le véhicule dépasse de la case', () => {
    const norm = normFor('pixel8', true);
    const { scales, warnings } = rowScales([[frame(200, 400)]], 'personnage', norm, 1);
    expect(scales[0]! * 400).toBeLessThanOrEqual(norm.frameWidth / 2);
    expect(warnings[0]).toMatch(/Véhicule trop grand/);
  });
});

describe('look 16 bits', () => {
  it('les mêmes planches que le 8 bits, avec leurs propres noms, et leur style', async () => {
    const { PIXEL16_SHEETS, PIXEL16_STYLE, to16 } = await import('../src/catalog/anim-pixel16');
    expect(PIXEL16_SHEETS.map((s) => s.id)).toEqual(PIXEL8_SHEETS.map((s) => to16(s.id)));
    const ids = sheetsFor(char).map((s) => s.id);
    for (const s of PIXEL16_SHEETS) {
      expect(ids).toContain(s.id);
      expect(genreOf(s)).toBe(s.id.includes('_skate') ? 'skate16' : 'pixel16');
      for (const a of sheetAnimations(s)) {
        expect(a.name).toMatch(/^p16_/);
      }
      const prompt = buildSheetPrompt(char, s);
      expect(prompt).toContain(PIXEL16_STYLE);
      expect(prompt).not.toMatch(/8 bits/);
    }
  });
});
